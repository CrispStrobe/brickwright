// SPDX-License-Identifier: BSD-3-Clause
#pragma once

// Included by each board transport inside its private namespace.
// The transport supplies the logical panel dimensions and pixel writes.

struct Point { int x, y; };
struct Rectangle { int left, top, right, bottom; };

constexpr Rectangle screen{0, 0, width - 1, height - 1};
constexpr uint16_t palette[] = {0, 0xf800, 0x07e0, 0xffe0, 0x001f, 0xf81f, 0x07ff, 0xffff};
constexpr uint8_t lengths[] = {0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
    0, 1, 2, 5, 0, 0, 1, 9, 8, 5, 0, 0, 4, 4, 0, 2};

bool ready;
uint8_t opcode, remaining, offset, mode;
uint8_t data[9];
Point cursor, previous, origin;
Rectangle viewport = screen;
uint16_t foreground = 0xffff;
uint16_t background;

int signedWord(int value) {
    const unsigned word = uint16_t(value);
    return word < 0x8000 ? int(word) : int(word) - 0x10000;
}

int logicalWord(const uint8_t *bytes) {
    return signedWord(bytes[0] | (bytes[1] << 8));
}

int absolute(int value) { return value < 0 ? -value : value; }

int scale(int value, int pixels, int units) {
    const int numerator = value * pixels;
    return numerator < 0 ? (numerator - units + 1) / units : numerator / units;
}

Point pixel(Point logical) {
    return {scale(logical.x, width, 1280), height - 1 - scale(logical.y, height, 1024)};
}

Rectangle extent(Point a, Point b) {
    return {min(a.x, b.x), min(a.y, b.y), max(a.x, b.x), max(a.y, b.y)};
}

Rectangle intersect(Rectangle a, Rectangle b) {
    return {max(a.left, b.left), max(a.top, b.top), min(a.right, b.right), min(a.bottom, b.bottom)};
}

bool empty(Rectangle bounds) {
    return bounds.left > bounds.right || bounds.top > bounds.bottom;
}

void paint(Rectangle area, uint16_t color) {
    const Rectangle clipped = intersect(area, viewport);
    if (!empty(clipped)) fill(clipped.left, clipped.top, clipped.right, clipped.bottom, color);
}

void dot(int x, int y, uint16_t color) {
    paint({x, y, x, y}, color);
}

void line(Point start, Point end, uint16_t color, bool omitEnd = false) {
    if (empty(intersect(extent(start, end), viewport))) return;
    if (start.x == end.x || start.y == end.y) {
        if (omitEnd) {
            if (start.x == end.x && start.y == end.y) return;
            if (start.x != end.x) end.x += start.x < end.x ? -1 : 1;
            else end.y += start.y < end.y ? -1 : 1;
        }
        paint(extent(start, end), color);
        return;
    }
    const int dx = absolute(end.x - start.x);
    const int dy = -absolute(end.y - start.y);
    const int stepX = end.x > start.x ? 1 : -1;
    const int stepY = end.y > start.y ? 1 : -1;
    int error = dx + dy;
    while (start.x != end.x || start.y != end.y) {
        dot(start.x, start.y, color);
        const int doubled = 2 * error;
        if (doubled >= dy) { error += dy; start.x += stepX; }
        if (doubled <= dx) { error += dx; start.y += stepY; }
    }
    if (!omitEnd) dot(end.x, end.y, color);
}

int edge(Point a, Point b, Point p) {
    return (b.x - a.x) * (p.y - a.y) - (b.y - a.y) * (p.x - a.x);
}

void triangle(Point a, Point b, Point c, uint16_t color) {
    const int winding = edge(a, b, c);
    if (winding == 0) {
        line(a, b, color);
        line(b, c, color);
        line(c, a, color);
        return;
    }
    const Rectangle bounds = intersect(viewport, {
        min(a.x, min(b.x, c.x)), min(a.y, min(b.y, c.y)),
        max(a.x, max(b.x, c.x)), max(a.y, max(b.y, c.y))
    });
    if (empty(bounds)) return;
    for (int y = bounds.top; y <= bounds.bottom; ++y) {
        int left = bounds.right + 1;
        int right = bounds.left - 1;
        for (int x = bounds.left; x <= bounds.right; ++x) {
            const Point p{x, y};
            const int ab = edge(a, b, p), bc = edge(b, c, p), ca = edge(c, a, p);
            if (winding > 0 ? min(ab, min(bc, ca)) >= 0 : max(ab, max(bc, ca)) <= 0) {
                left = min(left, x);
                right = x;
            }
        }
        if (left <= right) paint({left, y, right, y}, color);
    }
}

uint64_t square(int value) { return uint64_t(int64_t(value) * value); }

int integerRoot(uint64_t value) {
    uint64_t root = 0;
    uint64_t bit = uint64_t(1) << 62;
    while (bit > value) bit >>= 2;
    while (bit) {
        if (value >= root + bit) {
            value -= root + bit;
            root = (root >> 1) + bit;
        } else root >>= 1;
        bit >>= 2;
    }
    return int(root);
}

void ellipse(Point centre, int rx, int ry, bool filled, uint16_t color) {
    if (!rx || !ry) {
        line({centre.x - rx, centre.y - ry}, {centre.x + rx, centre.y + ry}, color);
        return;
    }
    const Rectangle bounds = intersect(viewport, {
        centre.x - rx, centre.y - ry, centre.x + rx, centre.y + ry
    });
    if (empty(bounds)) return;
    const uint64_t xx = square(rx), yy = square(ry);
    // A filled ellipse needs one SPI window per visible row.
    for (int y = bounds.top; y <= bounds.bottom; ++y) {
        const int span = integerRoot(xx * (yy - square(y - centre.y)) / yy);
        if (filled) paint({centre.x - span, y, centre.x + span, y}, color);
        else {
            dot(centre.x - span, y, color);
            dot(centre.x + span, y, color);
        }
    }
    if (filled) return;
    // The column sweep fills gaps where a shallow outline crosses several pixels in one row.
    for (int x = bounds.left; x <= bounds.right; ++x) {
        const int span = integerRoot(yy * (xx - square(x - centre.x)) / xx);
        dot(x, centre.y - span, color);
        dot(x, centre.y + span, color);
    }
}

void ensureDisplay() {
    if (!ready) {
        initialise();
        ready = true;
    }
}

void clearDisplay() {
    const bool alreadyReady = ready;
    ensureDisplay();
    // Both transports initialise to black, so the first black clear needs no second SPI pass.
    if (alreadyReady || background) paint(viewport, background);
}

void resetViewport() {
    viewport = screen;
    origin = cursor = previous = {0, 0};
}

void resetColors() {
    foreground = palette[7];
    background = palette[0];
}

uint16_t colorFor(uint8_t logical) {
    unsigned color = logical & 7;
    // The two-bit mode uses black, magenta, green and white.
    if (mode == 1) {
        constexpr unsigned mode1[] = {0, 5, 2, 7};
        color = mode1[color & 3];
    }
    return palette[color];
}

void plot() {
    const unsigned kind = data[0];
    const unsigned shape = kind & 0xf8;
    const unsigned operation = kind & 3;
    switch (shape) {
    case 0: case 8: case 64: case 80: case 96: case 144: case 152: case 192: case 200:
        break;
    default:
        return;
    }
    const Point start = cursor;
    const Point earlier = previous;
    const Point base = kind & 4 ? origin : start;
    const int x = logicalWord(data + 1), y = logicalWord(data + 3);
    previous = start;
    cursor = {signedWord(base.x + x), signedWord(base.y + y)};
    if (operation == 0 || operation == 2) return; // move or an unsupported readback operation
    ensureDisplay();
    const uint16_t color = operation == 3 ? background : foreground;
    const Point a = pixel(start), b = pixel(cursor);
    switch (shape) {
    case 0: case 8:
        line(a, b, color, shape == 8);
        break;
    case 64:
        dot(b.x, b.y, color);
        break;
    case 80:
        triangle(pixel(earlier), a, b, color);
        break;
    case 96:
        paint(extent(a, b), color);
        break;
    case 144: case 152: {
        const int dx = kind & 4 ? cursor.x - start.x : x;
        const int dy = kind & 4 ? cursor.y - start.y : y;
        const int radius = integerRoot(square(dx) + square(dy));
        ellipse(a, (radius * width + 640) / 1280, (radius * height + 512) / 1024, shape == 152, color);
        break;
    }
    case 192: case 200: {
        const Point centre = pixel(earlier);
        ellipse(centre, absolute(a.x - centre.x), absolute(b.y - centre.y), shape == 200, color);
        break;
    }
    }
}

void dispatch() {
    switch (opcode) {
    case 16:
        clearDisplay();
        break;
    case 18:
        if (data[0] == 0) {
            if (data[1] & 128) background = colorFor(data[1]);
            else foreground = colorFor(data[1]);
        }
        break;
    case 20:
        resetColors();
        break;
    case 22:
        mode = data[0];
        resetViewport();
        resetColors();
        clearDisplay();
        break;
    case 24: {
        const Point low{logicalWord(data), logicalWord(data + 2)};
        const Point high{logicalWord(data + 4), logicalWord(data + 6)};
        if (low.x > high.x || low.y > high.y) break;
        const Point bottomLeft = pixel({origin.x + low.x, origin.y + low.y});
        const Point topRight = pixel({origin.x + high.x, origin.y + high.y});
        viewport = intersect(screen, {bottomLeft.x, topRight.y, topRight.x, bottomLeft.y});
        break;
    }
    case 25:
        plot();
        break;
    case 26:
        resetViewport();
        break;
    case 29:
        origin = {logicalWord(data), logicalWord(data + 2)};
        break;
    }
}

void receiveVdu(uint8_t byte) {
    if (remaining) {
        data[offset++] = byte;
        if (--remaining == 0) dispatch();
        return;
    }
    if (byte >= sizeof lengths) return;
    opcode = byte;
    offset = 0;
    remaining = lengths[byte];
    if (!remaining) dispatch();
}
