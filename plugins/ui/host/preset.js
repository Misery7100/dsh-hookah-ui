/** The one of dsh's presets that new chats get (spec 0163 row 12): conversation and the web alone, or by the setting files and commands too. Both halves use it. */
export const presetOf = settings => settings?.chatTools === true ? 'standard' : 'chat'
