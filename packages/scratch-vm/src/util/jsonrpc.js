class JSONRPC {
    constructor () {
        this._requestID = 0;
        this._openRequests = new Map();
    }

    /**
     * Make an RPC request and retrieve the result.
     * @param {string} method - the remote method to call.
     * @param {object} params - the parameters to pass to the remote method.
     * @param {number} timeoutMs - optional deadline in milliseconds.
     * @returns {Promise} - a promise for the result of the call.
     */
    sendRemoteRequest (method, params, timeoutMs = 0) {
        return this._startRemoteRequest(method, params, timeoutMs).promise;
    }

    _startRemoteRequest (method, params, timeoutMs = 0) {
        const requestID = this._requestID++;
        const cancel = (error = new Error('Scratch Link request was cancelled')) => {
            this._takeOpenRequest(requestID)?.reject(error);
        };
        const promise = new Promise((resolve, reject) => {
            const timeout = timeoutMs > 0 ? setTimeout(() => {
                cancel(new Error(`Scratch Link request "${method}" timed out`));
            }, timeoutMs) : null;
            this._openRequests.set(requestID, {resolve, reject, timeout});
            try {
                this._sendRequest(method, params, requestID);
            } catch (error) {
                cancel(error);
            }
        });
        return {promise, cancel};
    }

    _takeOpenRequest (id) {
        const request = this._openRequests.get(id);
        if (!request) return undefined;
        this._openRequests.delete(id);
        clearTimeout(request.timeout);
        return request;
    }

    _rejectOpenRequests (error) {
        const requests = this._openRequests;
        this._openRequests = new Map();
        for (const request of requests.values()) {
            clearTimeout(request.timeout);
            request.reject(error);
        }
    }

    /**
     * Make an RPC notification with no expectation of a result or callback.
     * @param {string} method - the remote method to call.
     * @param {object} params - the parameters to pass to the remote method.
     */
    sendRemoteNotification (method, params) {
        this._sendRequest(method, params);
    }

    /**
     * Handle an RPC request from remote, should return a result or Promise for result, if appropriate.
     * @param {string} method - the method requested by the remote caller.
     * @param {object} params - the parameters sent with the remote caller's request.
     */
    didReceiveCall (/* method , params */) {
        throw new Error('Must override didReceiveCall');
    }

    _sendMessage (/* jsonMessageObject */) {
        throw new Error('Must override _sendMessage');
    }

    _sendRequest (method, params, id) {
        const request = {
            jsonrpc: '2.0',
            method,
            params
        };

        if (id !== null) {
            request.id = id;
        }

        this._sendMessage(request);
    }

    _handleMessage (json) {
        if (json.jsonrpc !== '2.0') {
            throw new Error(`Bad or missing JSON-RPC version in message: ${json}`);
        }
        if (Object.prototype.hasOwnProperty.call(json, 'method')) {
            this._handleRequest(json);
        } else {
            this._handleResponse(json);
        }
    }

    _sendResponse (id, result, error) {
        const response = {
            jsonrpc: '2.0',
            id
        };
        if (error) {
            response.error = error;
        } else {
            response.result = result || null;
        }
        this._sendMessage(response);
    }

    _handleResponse (json) {
        const {result, error, id} = json;
        const openRequest = this._takeOpenRequest(id);
        if (openRequest) {
            if (error) {
                openRequest.reject(error);
            } else {
                openRequest.resolve(result);
            }
        }
    }

    _handleRequest (json) {
        const {method, params, id} = json;
        const session = this._openRequests;
        const rawResult = this.didReceiveCall(method, params);
        if (id !== null && typeof id !== 'undefined') {
            Promise.resolve(rawResult).then(
                result => {
                    if (session === this._openRequests) this._sendResponse(id, result);
                },
                error => {
                    if (session === this._openRequests) this._sendResponse(id, null, error);
                }
            );
        }
    }
}

module.exports = JSONRPC;
