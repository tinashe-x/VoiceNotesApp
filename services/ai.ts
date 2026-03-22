import * as FileSystem from 'expo-file-system';

// In a production app, you would never ship API keys to the client.
// For the MVP, we use frontend fetching using Expo environment variables.
const GROQ_API_KEY = process.env.EXPO_PUBLIC_GROQ_API_KEY;

export async function transcribeAudio(audioUri: string): Promise<string> {
  if (!GROQ_API_KEY) {
    throw new Error('GROQ_API_KEY is not set. Please add EXPO_PUBLIC_GROQ_API_KEY to your .env file.');
  }

  // React Native's fetch supports FormData with file URIs
  const formData = new FormData();
  formData.append('file', {
    uri: audioUri,
    name: 'recording.m4a',
    type: 'audio/m4a',
  } as any);
  
  formData.append('model', 'whisper-large-v3-turbo');
  formData.append('response_format', 'json');

  const response = await fetch('https://api.groq.com/openai/v1/audio/transcriptions', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${GROQ_API_KEY}`,
      // Do NOT set Content-Type header manually when sending FormData in fetch; 
      // the browser/RN environment will set it automatically with the boundary.
    },
    body: formData,
  });

  if (!response.ok) {
    const errText = await response.text();
    console.error('Groq Transcription Error:', errText);
    throw new Error(`Transcription failed: ${response.status}`);
  }

  const data = await response.json();
  return data.text;
}

export async function generateSummary(transcript: string): Promise<string> {
  if (!GROQ_API_KEY) {
    throw new Error('GROQ_API_KEY is not set.');
  }

  const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${GROQ_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: 'llama-3.1-8b-instant',
      messages: [
        { 
          role: 'system', 
          content: 'You are an AI assistant that transforms raw voice note transcripts into a clean summary. Extract the main points and create a markdown list of any Action Items. Format beautifully with headings.' 
        },
        { 
          role: 'user', 
          content: `Please process the following transcript:\n\n${transcript}` 
        }
      ]
    }),
  });

  if (!response.ok) {
    const errText = await response.text();
    console.error('Groq LLM Error:', errText);
    throw new Error(`LLM Generation failed: ${response.status}`);
  }

  const data = await response.json();
  return data.choices[0].message.content;
}
