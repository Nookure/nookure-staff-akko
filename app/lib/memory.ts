export const formatMegabytes = (bytes: number): string => {
    if (bytes > 1024) {
        return `${(bytes / 1024).toFixed(2)} GB`;
    }

    return `${bytes.toFixed(2)} MB`;
};
