/* SPDX-License-Identifier: BSD-3-Clause */
#import <Foundation/Foundation.h>
#include <copyfile.h>
#include <errno.h>
#include <fcntl.h>
#include <signal.h>
#include <spawn.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <sys/event.h>
#include <sys/stat.h>
#include <sys/wait.h>
#include <unistd.h>

extern char **environ;

static BOOL reportFailure(NSString *state, NSString *message) {
    fprintf(stderr, "CrispBASIC IDE: %s\n", message.UTF8String);
    if (state) {
        NSString *log = [state stringByAppendingPathComponent:@"launch.log"];
        FILE *file = fopen(log.fileSystemRepresentation, "a");
        if (file) {
            fprintf(file, "%s %s\n", NSDate.date.description.UTF8String, message.UTF8String);
            fclose(file);
        }
    }
    return NO;
}

static BOOL copyFile(NSString *source, NSString *destination, copyfile_flags_t extra, NSError **error) {
    if (copyfile(source.fileSystemRepresentation, destination.fileSystemRepresentation, NULL, COPYFILE_DATA | extra) == 0)
        return YES;
    const int code = errno;
    if ((extra & COPYFILE_EXCL) && code == EEXIST) return YES;
    *error = [NSError errorWithDomain:NSPOSIXErrorDomain code:code userInfo:@{NSFilePathErrorKey:destination}];
    return NO;
}

static int observeSignals(void) {
    int queue = kqueue();
    if (queue < 0) return -1;
    struct kevent changes[3];
    const int signals[] = {SIGHUP, SIGINT, SIGTERM};
    // kqueue observes these signals even when their default actions are ignored.
    for (size_t i = 0; i < sizeof signals / sizeof *signals; ++i) {
        signal(signals[i], SIG_IGN);
        EV_SET(&changes[i], signals[i], EVFILT_SIGNAL, EV_ADD, 0, 0, NULL);
    }
    if (fcntl(queue, F_SETFD, FD_CLOEXEC) < 0 || kevent(queue, changes, 3, NULL, 0, NULL) < 0) {
        const int error = errno;
        close(queue);
        errno = error;
        return -1;
    }
    return queue;
}

static int spawnRenderer(NSString *executable, NSString *work, BOOL hidden, pid_t *pid) {
    if (chdir(work.fileSystemRepresentation) < 0) return errno;
    sigset_t defaults, mask;
    if (sigprocmask(SIG_SETMASK, NULL, &mask) < 0) return errno;
    sigemptyset(&defaults);
    sigaddset(&defaults, SIGHUP);
    sigaddset(&defaults, SIGINT);
    sigaddset(&defaults, SIGTERM);
    sigdelset(&mask, SIGHUP);
    sigdelset(&mask, SIGINT);
    sigdelset(&mask, SIGTERM);

    posix_spawnattr_t attributes;
    int error = posix_spawnattr_init(&attributes);
    if (error) return error;
    if (!(error = posix_spawnattr_setsigdefault(&attributes, &defaults)) &&
        !(error = posix_spawnattr_setsigmask(&attributes, &mask)) &&
        !(error = posix_spawnattr_setpgroup(&attributes, 0)) &&
        !(error = posix_spawnattr_setflags(&attributes, POSIX_SPAWN_SETPGROUP | POSIX_SPAWN_SETSIGDEF | POSIX_SPAWN_SETSIGMASK))) {
        char *const argv[] = {(char *)executable.fileSystemRepresentation, hidden ? "-hidden" : NULL, NULL};
        error = posix_spawn(pid, argv[0], NULL, &attributes, argv, environ);
    }
    posix_spawnattr_destroy(&attributes);
    return error;
}

static BOOL waitForRenderer(int queue, pid_t pid, NSString *state) {
    struct kevent change, event;
    EV_SET(&change, pid, EVFILT_PROC, EV_ADD | EV_ONESHOT, NOTE_EXIT, 0, NULL);
    BOOL cancelled = NO, failed = NO;
    if (kevent(queue, &change, 1, NULL, 0, NULL) == 0) {
        int count;
        do { count = kevent(queue, NULL, 0, &event, 1, NULL); } while (count < 0 && errno == EINTR);
        if (count > 0 && event.filter == EVFILT_SIGNAL && !(event.flags & EV_ERROR)) {
            cancelled = YES;
            kill(-pid, SIGTERM);
            const struct timespec grace = {0, 500000000};
            do { count = kevent(queue, NULL, 0, &event, 1, &grace); }
            while (count < 0 && errno == EINTR);
        } else if (count < 0 || (count > 0 && (event.flags & EV_ERROR))) {
            failed = YES;
        }
    } else if (errno != ESRCH) {
        failed = YES;
    }
    // A renderer exit can leave a Run or add-in child using the private runtime.
    // Stop the group before reaping its leader, while its PID is still reserved.
    kill(-pid, SIGKILL);
    int status;
    pid_t waited;
    do { waited = waitpid(pid, &status, 0); } while (waited < 0 && errno == EINTR);
    if (waited < 0 || failed) return reportFailure(state, @"Could not observe the renderer lifecycle");
    if (cancelled || (WIFEXITED(status) && WEXITSTATUS(status) == 0)) return YES;
    const int code = WIFEXITED(status) ? WEXITSTATUS(status) : 128 + WTERMSIG(status);
    return reportFailure(state, [NSString stringWithFormat:@"In-process IDE exited with status %d", code]);
}

static BOOL configureRenderer(NSString *program, NSString *work, NSString *user, NSString *temporary,
        NSString *name, NSString *demo, BOOL headless, BOOL hiddenCocoa) {
    if (setenv("CRISP_BASIC_SOURCE", [program stringByAppendingPathComponent:@"dispatcher.bas"].fileSystemRepresentation, 1) ||
        setenv("CRISP_BASIC_PROGRAM_PATH", [work stringByAppendingPathComponent:@"dispatcher.bas"].fileSystemRepresentation, 1) ||
        setenv("CRISP_BASIC_CWD", work.fileSystemRepresentation, 1) ||
        setenv("CRISP_BASIC_BATCH", "1", 1) ||
        setenv("CRISPBASIC_IN_PROCESS_LIBRARY", [program stringByAppendingPathComponent:@"editor.dylib"].fileSystemRepresentation, 1) ||
        setenv("CFFIXED_USER_HOME", user.fileSystemRepresentation, 1) ||
        setenv("TMPDIR", temporary.fileSystemRepresentation, 1) ||
        setenv("CRISPBASIC_SDL_TEMP_DIR", temporary.fileSystemRepresentation, 1) ||
        setenv("SDL_VIDEODRIVER", headless && !hiddenCocoa ? "dummy" : "cocoa", 1)) return NO;
    if (headless && (setenv("SDL_AUDIODRIVER", "dummy", 1) || setenv("SDL_MAC_BACKGROUND_APP", "1", 1))) return NO;
    if (headless && !hiddenCocoa && setenv("SDL_RENDER_DRIVER", "software", 1)) return NO;
    if (hiddenCocoa && unsetenv("SDL_RENDER_DRIVER")) return NO;
    if ([name isEqualToString:@"SDLIDE"])
        return setenv("CRISPBASIC_IN_PROCESS_DOCUMENT", demo.fileSystemRepresentation, 1) == 0;
    return unsetenv("CRISPBASIC_IN_PROCESS_DOCUMENT") == 0;
}

static BOOL launch(NSString *resources, NSString *state, NSString *name, NSString *temporary, BOOL headless, BOOL hiddenCocoa, int queue) {
    NSFileManager *files = NSFileManager.defaultManager;
    NSError *error = nil;
    NSString *work = [state stringByAppendingPathComponent:@"Workspace"];
    NSString *user = [state stringByAppendingPathComponent:@"Preferences"];
    NSString *program = [resources stringByAppendingPathComponent:@"program"];
    NSString *runtime = [resources stringByAppendingPathComponent:@"runtime"];
    NSString *executable = [temporary stringByAppendingPathComponent:@"bbcsdl"];
    NSString *demo = [work stringByAppendingPathComponent:@"hello.bbc"];
    if (![files createDirectoryAtPath:work withIntermediateDirectories:YES attributes:nil error:&error] ||
        ![files createDirectoryAtPath:user withIntermediateDirectories:YES attributes:nil error:&error])
        return reportFailure(state, error.localizedDescription);
    NSArray<NSString *> *companions = [files contentsOfDirectoryAtPath:program error:&error];
    if (!companions) return reportFailure(state, error.localizedDescription);
    for (NSString *file in companions) {
        if ([file isEqualToString:@"editor.dylib"] || [file isEqualToString:@"dispatcher.bas"]) continue;
        if (!copyFile([program stringByAppendingPathComponent:file], [work stringByAppendingPathComponent:file], COPYFILE_EXCL, &error))
            return reportFailure(state, error.localizedDescription);
    }
    if (!copyFile([resources stringByAppendingPathComponent:@"hello.bbc"], demo, COPYFILE_EXCL, &error) ||
        !copyFile([runtime stringByAppendingPathComponent:@"bbcsdl"], executable, 0, &error) ||
        ![files createSymbolicLinkAtPath:[temporary stringByAppendingPathComponent:@"lib"]
                   withDestinationPath:[runtime stringByAppendingPathComponent:@"lib"] error:&error])
        return reportFailure(state, error.localizedDescription);
    if (chmod(executable.fileSystemRepresentation, 0700) ||
        !configureRenderer(program, work, user, temporary, name, demo, headless, hiddenCocoa))
        return reportFailure(state, @(strerror(errno)));

    pid_t pid;
    const int status = spawnRenderer(executable, work, hiddenCocoa, &pid);
    if (status) return reportFailure(state, @(strerror(status)));
    return waitForRenderer(queue, pid, state);
}

int main(void) {
    @autoreleasepool {
        NSString *resources = NSBundle.mainBundle.resourcePath;
        NSDictionary<NSString *, NSString *> *env = NSProcessInfo.processInfo.environment;
        NSData *bytes = [NSData dataWithContentsOfFile:[resources stringByAppendingPathComponent:@"program.json"]];
        id program = bytes ? [NSJSONSerialization JSONObjectWithData:bytes options:0 error:NULL] : nil;
        id name = [program isKindOfClass:NSDictionary.class] ? program[@"name"] : nil;
        if (![name isKindOfClass:NSString.class] || (![name isEqualToString:@"SDLIDE"] && ![name isEqualToString:@"touchide"])) {
            reportFailure(nil, @"Invalid in-process preview metadata");
            return 1;
        }
        NSString *base = env[@"CRISPBASIC_IDE_PREVIEW_HOME"] ?: [(env[@"HOME"] ?: NSHomeDirectory())
            stringByAppendingPathComponent:@"Library/Application Support/CrispBASIC IDE Preview"];
        if (!base.isAbsolutePath) base = [NSFileManager.defaultManager.currentDirectoryPath stringByAppendingPathComponent:base];
        NSString *state = [[base stringByAppendingPathComponent:[name stringByAppendingString:@" In Process"]] stringByStandardizingPath];
        const BOOL headless = [env[@"CRISPBASIC_IDE_PREVIEW_HEADLESS"] isEqualToString:@"1"];
        const BOOL hiddenCocoa = headless && [env[@"CRISPBASIC_IDE_PREVIEW_HEADLESS_COCOA"] isEqualToString:@"1"];
        const int queue = observeSignals();
        if (queue < 0) {
            reportFailure(state, @(strerror(errno)));
            return 1;
        }
        // The IDE shares its private temporary directory with child interpreters.
        // Keep the path short enough for BASIC's 255-byte *RUN command.
        char scratch[] = "/tmp/crispbasic-ide-XXXXXX";
        NSString *temporary = mkdtemp(scratch) ? @(scratch) : nil;
        BOOL success = temporary ? launch(resources, state, name, temporary, headless, hiddenCocoa, queue) :
            reportFailure(state, @(strerror(errno)));
        if (temporary) [NSFileManager.defaultManager removeItemAtPath:temporary error:NULL];
        close(queue);
        return success ? 0 : 1;
    }
}
