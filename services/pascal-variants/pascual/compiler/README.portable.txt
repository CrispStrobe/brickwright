Pascual offline editor

1. Extract the ZIP into a folder. Open compiler.html directly in Chromium.
2. The editor starts with the Pascal source in checksum.pas. Choose Translate
   to C, then Download C project. The downloaded ZIP contains your edited
   Pascal, its generated C, the native runtime, the CrispLib CRC-16 provider
   and the Makefile.
3. On Linux with Clang, GNU make and the C development headers installed,
   extract that downloaded ZIP and run:
       make CC=clang
       ./app
   The original example prints 10673. Change the last digit in the editor
   from 9 to 8, translate again, extract the new project and run it to get
   14736.

Translation runs entirely in the browser, including offline. Paste single-file
programs directly into main.pas. Editing invalidates the previous download.
The generated program runs on your desktop under your own account. Third-party
notices for the compiler and its host appear under Third-party notices in
compiler.html. Every generated project carries its runtime and provider notices.
