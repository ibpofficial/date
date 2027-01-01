let modelPromise = null;

async function getCocoModel() {
  if (!modelPromise) {
    modelPromise = (async () => {
      try {
        const tf = await import('@tensorflow/tfjs');
        try {
          await tf.ready();
        } catch {
          await tf.setBackend('cpu');
          await tf.ready();
        }
        const cocoSsd = await import('@tensorflow-models/coco-ssd');
        return await cocoSsd.load({ base: 'lite_mobilenet_v2' });
      } catch (err) {
        modelPromise = null;
        throw err;
      }
    })();
  }
  return modelPromise;
}

function loadImageElement(dataUrl) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Could not decode image.'));
    img.src = dataUrl;
  });
}

async function detectWithBrowserFaceDetector(img) {
  if (typeof window === 'undefined' || typeof window.FaceDetector !== 'function') {
    return null;
  }
  try {
    const detector = new window.FaceDetector({ fastMode: true, maxDetectedFaces: 3 });
    const faces = await detector.detect(img);
    if (Array.isArray(faces) && faces.length > 0) {
      return {
        checked: true,
        hasHuman: true,
        reason: 'A face was detected. Only upload photos without people.',
      };
    }
    return { checked: true, hasHuman: false };
  } catch {
    return null;
  }
}

/**
 * Runs a local person/face detection check on a compressed image.
 */
export async function detectHumanLocally(dataUrl) {
  try {
    const img = await loadImageElement(dataUrl);

    try {
      const model = await getCocoModel();
      const predictions = await model.detect(img);
      const personHit = predictions.find(
        (p) => p.class === 'person' && (p.score || 0) >= 0.3
      );
      if (personHit) {
        return {
          checked: true,
          hasHuman: true,
          reason: `Person detected (${Math.round(personHit.score * 100)}% confidence). Only upload photos without people.`,
        };
      }
      return { checked: true, hasHuman: false };
    } catch (cocoErr) {
      const faceFallback = await detectWithBrowserFaceDetector(img);
      if (faceFallback) return faceFallback;
      console.warn('[localHumanDetector] failed:', cocoErr?.message || cocoErr);
      return { checked: false, hasHuman: false };
    }
  } catch (err) {
    console.warn('[localHumanDetector] image decode failed:', err?.message || err);
    return { checked: false, hasHuman: false };
  }
}
