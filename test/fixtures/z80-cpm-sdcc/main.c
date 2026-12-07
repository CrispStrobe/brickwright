int total;
int square(int x) {
    return x * x;
}
int main(void) {
    int i;
    for (i = 1; i <= 3; i++) {
        total += square(i);
    }
    return 0;
}
