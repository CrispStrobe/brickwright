/** Legacy extensions can emit peripheral events without an extension ID. */
export const peripheralEventMatches = (extensionId, event) =>
    !event?.extensionId || event.extensionId === extensionId;
