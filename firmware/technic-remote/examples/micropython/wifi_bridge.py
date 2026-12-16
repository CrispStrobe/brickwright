"""Connect to the Technic ESP32 bridge, or run the MK 4.0 demo."""
import network
import socket
import time

# Fill in the bridge SSID and password printed at startup.
SSID = ""
PASSWORD = ""
POST_STATUS = {"/bind": b"202", "/drive": b"204"}


def request(path, body=None):
    stream = socket.socket()
    stream.settimeout(1)
    try:
        stream.connect(("192.168.4.1", 80))
        method = "POST" if body is not None else "GET"
        payload = body or b""
        headers = ("%s %s HTTP/1.0\r\nHost: 192.168.4.1\r\n"
                   "X-Brickwright-Control: 1\r\nContent-Type: text/plain\r\n"
                   "Content-Length: %d\r\nConnection: close\r\n\r\n"
                   % (method, path, len(payload)))
        stream.write(headers.encode() + payload)
        status = stream.readline()
        expected = b"200" if body is None else POST_STATUS[path]
        if status.split()[1:2] != [expected]:
            raise OSError("bridge request failed: %s" % status)
        if body is None:
            length = -1
            while True:
                header = stream.readline()
                if header == b"\r\n":
                    break
                if not header:
                    raise OSError("bridge response ended before the body")
                if header.lower().startswith(b"content-length:"):
                    size = header.split(b":", 1)[1].strip()
                    if size.isdigit():
                        length = int(size)
            if not 0 <= length <= 32:
                raise OSError("invalid bridge response length")
            return stream.read(length)
    finally:
        stream.close()


def connect(ssid, password):
    if not ssid:
        raise ValueError("set the bridge SSID and password")
    wifi = network.WLAN(network.STA_IF)
    wifi.active(True)
    wifi.connect(ssid, password)
    started = time.ticks_ms()
    while not wifi.isconnected():
        if time.ticks_diff(time.ticks_ms(), started) >= 10000:
            raise OSError("bridge Wi-Fi connection timed out")
        time.sleep_ms(100)


def demo():
    connect(SSID, PASSWORD)
    request("/bind", b"")
    time.sleep_ms(1300)
    try:
        for _ in range(5):
            request("/drive", b"KHHH")
            time.sleep_ms(100)
    finally:
        request("/drive", b"HHHH")


if __name__ == "__main__":
    demo()
