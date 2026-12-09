// Open the Robot Lab Examples gallery. Closing a lesson read from the gallery
// returns to the gallery (sim-lab-pane closeLesson, bff8be4c5), whose overlay
// then covers the toolbar's Examples button: use the open gallery as it is.
export async function openSimLabExamples (page) {
    const gallery = page.getByTestId('bw-sim-examples');
    if (!await gallery.isVisible().catch(() => false)) await page.getByTestId('bw-sim-lab-examples').click();
    return gallery;
}
