import CoreFoundation
import Foundation
import PerfectWebSockets

// TODO: implement remaining JSON-RPC 2.0 features like batching
class Session {
    // Keep this in sync with the version number in `NetworkProtocol.md`
    private let NetworkProtocolVersion: String = "1.2"

    typealias RequestID = Int
    typealias JSONRPCCompletionHandler = (_ result: Any?, _ error: JSONRPCError?) -> Void

    let socketProtocol: String? = nil // must match client sub-protocol
    private let webSocket: WebSocket
    private var nextId: RequestID = 0
    private var completionHandlers: [RequestID: (complete: JSONRPCCompletionHandler, deadline: DispatchWorkItem)] = [:]
    private var activeRequestDeadline: DispatchWorkItem?
    var requestTimeout: DispatchTimeInterval { .seconds(15) }
    var onTransportClosed: ((String) -> Void)?

    private let socketReadSemaphore = DispatchSemaphore(value: 1)
    private let requests = ScratchLinkRequestQueue()  // patched: keep CoreBluetooth callbacks and session closure responsive while a request waits

    required init(withSocket webSocket: WebSocket) throws {
        self.webSocket = webSocket
    }

    func handleSession(webSocket: WebSocket) {
        var message = ""
        var keepGoing = true

        while keepGoing {
            socketReadSemaphore.wait()
            // Perfect will automatically convert binary messages to look like text messages
            // TODO: consider inspecting `op` for text/binary so we can send a matched response
            webSocket.readStringMessage { text, _, isFinal in
                self.socketReadSemaphore.signal()
                guard let text = text else {
                    // This block will be executed if, for example, the browser window is closed.
                    keepGoing = false
                    self.sessionWasClosed()
                    return
                }
                message.append(contentsOf: text)
                if isFinal {
                    let wholeMessage = message
                    message = ""
                    self.didReceiveText(wholeMessage)
                }
            }
        }
    }

    // Override this to clean up session-specific resources, if any.
    func sessionWasClosed() {
        guard !requests.closed else { return }
        requests.close()
        onTransportClosed = nil
        activeRequestDeadline?.cancel()
        activeRequestDeadline = nil
        let pending = completionHandlers.values
        completionHandlers.removeAll()
        for request in pending {
            request.deadline.cancel()
            request.complete(nil, JSONRPCError.internalError(data: "Session closed"))
        }
        webSocket.close()
    }

    func terminateTransport(_ reason: String) {
        let onClose = onTransportClosed
        sessionWasClosed()
        onClose?(reason)
    }

    func didReceiveText(_ text: String) {
        guard !requests.closed else { return }
        let decoded = try? JSONSerialization.jsonObject(with: Data(text.utf8), options: [.fragmentsAllowed])
        if let message = decoded as? [String: Any], message["method"] == nil,
           message["result"] != nil || message["error"] != nil {
            // Replies can unblock the active request. They must not wait behind it.
            didReceiveResponse(message)
            return
        }

        requests.enqueue { [weak self] finished in
            guard let self else {
                finished()
                return
            }
            self.didReceiveMessage(decoded) { [weak self] response in
                defer { finished() }
                guard let self, !self.requests.closed, let response else { return }
                self.writeFrame(response)
            }
        }
    }

    // Override this to handle received RPC requests & notifications.
    // Call this method with `await super.DidReceiveCall(...)` to implement default calls like `getVersion`.
    // Call the completion handler when done with a request:
    // - pass your call's "return value" (or nil) as `result` on success
    // - pass an instance of `JSONRPCError` for `error` on failure
    // You may also throw a `JSONRPCError` (or any other `Error`) iff it is encountered synchronously.
    func didReceiveCall(_ method: String, withParams params: [String: Any],
                        completion: @escaping JSONRPCCompletionHandler) throws {
        switch method {
        case "pingMe":
            completion("willPing", nil)
            sendRemoteRequest("ping") { (result: Any?, _: JSONRPCError?) in
                print("Got result from ping:", String(describing: result))
            }
        case "getVersion":
            completion(getVersion(), nil)
        default:
            throw JSONRPCError.methodNotFound(data: method)
        }
    }

    // Create an associative array containing version information. All version values must be strings.
    // This base version puts the network protocol version in a property called `protocol`.
    // Subclasses may choose to override this method to add more info; the recommended pattern is:
    //   var versionInfo = super.getVersion()
    //   versionInfo["mySpecialVersion"] = someValue
    //   return versionInfo
    func getVersion() -> [String: String] {
        let versionInfo: [String: String] = [
            "protocol": NetworkProtocolVersion
        ]
        return versionInfo
    }

    // Pass nil for the completion handler to send a Notification
    // Note that the closure is automatically @escaping by virtue of being part of an aggregate (Optional)
    func sendRemoteRequest(_ method: String, withParams params: [String: Any]? = nil,
                           completion: JSONRPCCompletionHandler? = nil) {
        guard !requests.closed else {
            completion?(nil, JSONRPCError.internalError(data: "Session closed"))
            return
        }
        var request: [String: Any] = ["jsonrpc": "2.0", "method": method]
        request["params"] = params
        let requestId = completion.map { _ in getNextId() }
        request["id"] = requestId
        guard let data = encodeFrame(request) else {
            completion?(nil, JSONRPCError.internalError(data: "Could not encode peer request"))
            return
        }
        if let requestId, let completion {
            let deadline = DispatchWorkItem { [weak self] in
                self?.completePeerRequest(requestId, nil, .applicationError(data: "Peer request timed out: \(method)"))
            }
            completionHandlers[requestId] = (completion, deadline)
            DispatchQueue.main.asyncAfter(deadline: .now() + requestTimeout, execute: deadline)
        }
        writeFrame(data)
    }

    func sendErrorNotification(_ error: JSONRPCError) throws {
        guard !requests.closed else { return }
        guard let data = encodeFrame(makeResponse(forId: NSNull(), nil, error)) else {
            throw SerializationError.internalError("Could not encode error notification")
        }
        writeFrame(data)
    }

    private func encodeFrame(_ message: [String: Any]) -> Data? {
        guard JSONSerialization.isValidJSONObject(message) else { return nil }
        return try? JSONSerialization.data(withJSONObject: message)
    }

    private func writeFrame(_ data: Data) {
        webSocket.sendStringMessage(string: String(decoding: data, as: UTF8.self), final: true) {}
    }

    func makeResponse(forId responseId: Any, _ result: Any?, _ error: JSONRPCError?) -> [String: Any] {
        var response: [String: Any] = [
            "jsonrpc": "2.0"
        ]
        response["id"] = responseId
        if let error = error {
            var jsonError: [String: Any] = [
                "code": error.code,
                "message": error.message
            ]
            if let data = error.data {
                jsonError["data"] = data
            }
            response["error"] = jsonError
        } else {
            // If there's no error then we must include this as a success flag, even if the value is null
            response["result"] = result ?? NSNull()
        }

        return response
    }

    private func didReceiveMessage(_ decoded: Any?, completion: @escaping (Data?) -> Void) {
        func respond(_ id: Any, _ result: Any?, _ error: JSONRPCError?) {
            if let data = encodeFrame(makeResponse(forId: id, result, error)) {
                completion(data)
            } else {
                completion(encodeFrame(makeResponse(forId: id, nil,
                    JSONRPCError.internalError(data: "Could not encode response"))))
            }
        }

        guard let decoded else {
            respond(NSNull(), nil, JSONRPCError.parseError(data: "Invalid JSON"))
            return
        }
        guard let message = decoded as? [String: Any],
              message["jsonrpc"] as? String == "2.0",
              let method = message["method"] as? String,
              message["result"] == nil, message["error"] == nil else {
            respond(NSNull(), nil, JSONRPCError.invalidRequest(data: "Invalid request envelope"))
            return
        }

        let id = message["id"]
        if let id, !(id is String || id is NSNull || numericID(id) != nil) {
            respond(NSNull(), nil, JSONRPCError.invalidRequest(data: "Invalid request ID"))
            return
        }
        var completed = false
        func complete(_ result: Any?, _ error: JSONRPCError?) {
            guard !completed, !requests.closed else { return }
            completed = true
            activeRequestDeadline?.cancel()
            activeRequestDeadline = nil
            if let id {
                respond(id, result, error)
            } else {
                // Notifications still execute their method and release the queue.
                completion(nil)
            }
        }
        let params = message["params"] as? [String: Any]
        if message["params"] != nil && params == nil {
            complete(nil, JSONRPCError.invalidParams(data: "Expected named parameters"))
            return
        }
        do {
            try didReceiveCall(method, withParams: params ?? [:], completion: complete)
        } catch {
            complete(nil, (error as? JSONRPCError) ?? JSONRPCError.internalError())
        }

        guard !completed, !requests.closed else { return }
        let deadline = DispatchWorkItem { [weak self] in
            guard let self, !self.requests.closed else { return }
            let reason = "Bluetooth request timed out: \(method)"
            if let id, let data = self.encodeFrame(self.makeResponse(forId: id, nil, .applicationError(data: reason))) {
                self.writeFrame(data)
            }
            // A late CoreBluetooth callback cannot be assigned to a later RPC.
            self.terminateTransport(reason)
        }
        activeRequestDeadline = deadline
        DispatchQueue.main.asyncAfter(deadline: .now() + requestTimeout, execute: deadline)
    }

    private func numericID(_ value: Any?) -> NSNumber? {
        guard let number = value as? NSNumber, CFGetTypeID(number) != CFBooleanGetTypeID() else { return nil }
        return number
    }

    private func didReceiveResponse(_ message: [String: Any]) {
        guard message["jsonrpc"] as? String == "2.0",
              let requestId = numericID(message["id"]) as? RequestID else { return }
        let result = message["result"]
        let errorValue = message["error"]
        guard (result == nil) != (errorValue == nil) else { return }
        if let errorValue {
            guard let error = errorValue as? [String: Any],
                  numericID(error["code"]) as? Int != nil,
                  error["message"] is String else { return }
            completePeerRequest(requestId, nil, JSONRPCError(fromJSON: error))
        } else {
            completePeerRequest(requestId, result is NSNull ? nil : result, nil)
        }
    }

    private func completePeerRequest(_ id: RequestID, _ result: Any?, _ error: JSONRPCError?) {
        guard let request = completionHandlers.removeValue(forKey: id) else { return }
        request.deadline.cancel()
        request.complete(result, error)
    }

    private func getNextId() -> RequestID {
        let result = self.nextId
        self.nextId += 1
        return result
    }
}
