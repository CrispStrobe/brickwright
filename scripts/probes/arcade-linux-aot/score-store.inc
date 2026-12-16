// SPDX-License-Identifier: BSD-3-Clause
// Each game uses one signed record, as in the pinned SDK. A separate lock
// protects the read/compare/replace sequence when two copies finish together.
enum { SCORE_NAME_SIZE = 80, SCORE_RECORD_SIZE = 32 };
static bool score_needs_session;

static bool better_arcade_score(int32_t candidate, int32_t previous) {
    return finish_scoring == ARCADE_SCORE_LOW ? candidate < previous : candidate > previous;
}

static int open_score_file(int directory, const char *name, int flags) {
    const int fd = openat(directory, name, flags | O_CLOEXEC | O_NOFOLLOW | O_NONBLOCK, 0600);
    if (fd < 0) return -1;
    struct stat status;
    if (fstat(fd, &status) == 0 && S_ISREG(status.st_mode)) return fd;
    close(fd);
    errno = EINVAL;
    return -1;
}

static bool load_arcade_best(int directory, const char *name, bool *found, int32_t *score) {
    const int fd = open_score_file(directory, name, O_RDONLY);
    if (fd < 0) return errno == ENOENT;
    FILE *file = fdopen(fd, "r");
    if (!file) {
        close(fd);
        return false;
    }
    char data[SCORE_RECORD_SIZE] = "";
    const size_t bytes = fread(data, 1, sizeof(data) - 1, file);
    const bool read_ok = !ferror(file);
    fclose(file);
    if (!read_ok) return false;
    if (bytes <= 6 || strncmp(data, "BWAS1 ", 6) != 0) return true;
    errno = 0;
    const intmax_t value = strtoimax(data + 6, NULL, 10);
    if (errno || value < INT32_MIN || value > INT32_MAX) return true;
    char canonical[SCORE_RECORD_SIZE];
    const int length = snprintf(canonical, sizeof(canonical), "BWAS1 %" PRId32 "\n", (int32_t)value);
    if (bytes == (size_t)length && memcmp(data, canonical, bytes) == 0) {
        *found = true;
        *score = (int32_t)value;
    }
    return true;
}

static bool save_arcade_best(int directory, const char *name, int32_t score) {
    char temporary[SCORE_NAME_SIZE];
    snprintf(temporary, sizeof(temporary), "%s.tmp", arcade_score_id);
    // The per-game lock also covers this temporary file and any stale copy.
    if (unlinkat(directory, temporary, 0) != 0 && errno != ENOENT) return false;
    const int fd = open_score_file(directory, temporary, O_WRONLY | O_CREAT | O_EXCL);
    if (fd < 0) return false;
    const bool written = dprintf(fd, "BWAS1 %" PRId32 "\n", score) > 0 && fsync(fd) == 0;
    const bool closed = close(fd) == 0;
    if (written && closed && renameat(directory, temporary, directory, name) == 0) {
        return fsync(directory) == 0;
    }
    unlinkat(directory, temporary, 0);
    return false;
}

static bool update_session_best(int32_t candidate) {
    const bool improved = !best_score_set || better_arcade_score(candidate, best_score);
    if (improved) best_score = candidate;
    best_score_set = true;
    return improved;
}

static int open_arcade_score_directory(void) {
    char *path = SDL_GetPrefPath("Brickwright", "Arcade");
    if (!path) return -1;
    const int directory = open(path, O_RDONLY | O_DIRECTORY | O_CLOEXEC);
    SDL_free(path);
    return directory;
}

static bool arcade_scores_persist(void) {
    const char *persist_probe = SDL_getenv("BW_ARCADE_PROBE_PERSIST_SCORES");
    return !probe_input || (persist_probe && strcmp(persist_probe, "1") == 0);
}

int32_t game_info_best_score(void) {
    static bool checked;
    if (!checked && !best_score_set && arcade_scores_persist()) {
        checked = true;
        const int directory = open_arcade_score_directory();
        if (directory >= 0) {
            char name[SCORE_NAME_SIZE];
            snprintf(name, sizeof(name), "%s.score", arcade_score_id);
            load_arcade_best(directory, name, &best_score_set, &best_score);
            close(directory);
        }
    }
    return best_score;
}

static bool record_arcade_best(int32_t candidate, int32_t *previous) {
    if (!arcade_scores_persist()) {
        score_needs_session = true;
        *previous = best_score;
        return update_session_best(candidate);
    }
    const int directory = open_arcade_score_directory();
    char name[SCORE_NAME_SIZE], lock_name[SCORE_NAME_SIZE];
    snprintf(name, sizeof(name), "%s.score", arcade_score_id);
    snprintf(lock_name, sizeof(lock_name), "%s.lock", arcade_score_id);
    const int lock = directory < 0 ? -1 : open_score_file(directory, lock_name, O_WRONLY | O_CREAT);
    bool stored = false;
    int32_t saved = 0;
    const bool loaded = lock >= 0 && flock(lock, LOCK_EX) == 0 &&
        load_arcade_best(directory, name, &stored, &saved);
    if (loaded && !score_needs_session) {
        best_score_set = stored;
        best_score = saved;
    } else if (loaded && stored) {
        update_session_best(saved);
    }
    *previous = best_score;
    const bool improved = update_session_best(candidate);
    const bool persisted = loaded && ((stored && best_score == saved) ||
        save_arcade_best(directory, name, best_score));
    if (lock >= 0) close(lock);
    if (directory >= 0) close(directory);
    score_needs_session = !persisted;
    if (!persisted) fputs("Arcade could not save the best score. It remains available for this session.\n", stderr);
    return improved;
}
