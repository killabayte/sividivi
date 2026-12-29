/** New Year's Eve at home lasts from 31 December to the old New Year, 14 January. */
export const isEve = (day: string): boolean => /-(12-31|01-0\d|01-1[0-4])$/.test(day);
