#include <unistd.h>
int main(void) { return write(1, "entered main\n", 13) != 13; }
