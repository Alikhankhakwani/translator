// background.js - Multiple proxies + detailed logging

const GEMINI_API_KEY = 'AIzaSyCFTbbXm9n7VgBZd5XlxseB9TNsFuuqun4'; // Replace with your actual key

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'translateImages') {
    (async () => {
      try {
        if (!request.imageUrls || !request.imageUrls.length) {
          throw new Error('No image URLs provided');
        }

        const allStructuredData = [];
        const proxies = [
          'https://corsproxy.io/?',
          'https://api.allorigins.win/raw?url=',
          'https://crossorigin.me/'
        ];

        for (const [index, url] of request.imageUrls.entries()) {
          console.log(`[Panel ${index + 1}] Trying to fetch: ${url}`);

          let blob = null;
          for (const proxy of proxies) {
            const proxyUrl = proxy + encodeURIComponent(url);
            console.log(`[Panel ${index + 1}] Trying proxy: ${proxyUrl}`);

            try {
              const response = await fetch(proxyUrl);
              if (response.ok) {
                blob = await response.blob();
                console.log(`[Panel ${index + 1}] Success with ${proxy} (size: ${blob.size} bytes)`);
                break;
              } else {
                console.warn(`[Panel ${index + 1}] Proxy ${proxy} failed: ${response.status}`);
              }
            } catch (e) {
              console.warn(`[Panel ${index + 1}] Proxy ${proxy} error:`, e.message);
            }
          }

          if (!blob) {
            console.error(`[Panel ${index + 1}] All proxies failed - skipping panel`);
            continue;
          }

          const base64 = await new Promise((resolve) => {
            const reader = new FileReader();
            reader.onload = () => resolve(reader.result.split(',')[1]);
            reader.readAsDataURL(blob);
          });

          console.log(`[Panel ${index + 1}] Base64 prepared (length: ${base64.length})`);

          const parts = [
            {
              text: `This is a manhwa panel. Detect ALL Korean text in speech bubbles, narration, sound effects, and any other text. 
OCR the text and translate to natural English. 
Provide bounding box in absolute pixel coordinates from top-left of the image.

Output ONLY valid JSON array:
[
  {"original_text":"...","translated_text":"...","bbox":{"x":number,"y":number,"width":number,"height":number}}
]
Be comprehensive.`
            },
            { inline_data: { mime_type: 'image/png', data: base64 } }
          ];

          const apiResponse = await fetch(
            `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${GEMINI_API_KEY}`,
            {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                contents: [{ parts }],
                generationConfig: { temperature: 0.2, response_mime_type: 'application/json' }
              })
            }
          );

          if (!apiResponse.ok) {
            const errText = await apiResponse.text();
            console.error(`[Panel ${index + 1}] Gemini error: ${apiResponse.status} - ${errText}`);
            continue;
          }

          const json = await apiResponse.json();
          const rawOutput = json.candidates?.[0]?.content?.parts?.[0]?.text || '';

          let panelData;
          try {
            panelData = JSON.parse(rawOutput);
            console.log(`[Panel ${index + 1}] Success: ${panelData.length} text segments`);
          } catch (e) {
            console.warn(`[Panel ${index + 1}] Invalid JSON:`, rawOutput);
            continue;
          }

          allStructuredData.push({
            panel: index + 1,
            text_segments: panelData
          });
        }

        if (allStructuredData.length === 0) {
          throw new Error('No panels were successfully processed');
        }

        console.log(`All done - ${allStructuredData.length} panels processed`);
        sendResponse({ structuredData: allStructuredData });
      } catch (error) {
        console.error('Background error:', error);
        sendResponse({ error: error.message });
      }
    })();

    return true;
  }
});