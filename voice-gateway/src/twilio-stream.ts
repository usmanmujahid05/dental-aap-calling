export class TwilioStreamHandler {
  static generateAudioPayload(streamSid: string, base64Audio: string) {
    return JSON.stringify({
      event: 'media',
      streamSid,
      media: {
        payload: base64Audio
      }
    });
  }

  static generateClearEvent(streamSid: string) {
    return JSON.stringify({
      event: 'clear',
      streamSid
    });
  }
}
