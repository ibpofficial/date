let modelPromise = null;

async function getCocoModel() {
  if (!modelPromise) {
    modelPromise = (async () => {
      const tf = await import('@tensorflow/tfjs');
      await tf.ready();
      const cocoSsd = await import('@tensorflow-models/coco-ssd');
      return cocoSsd.load({ base: 'lite_mobilenet_v2' });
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

/**
 * Runs a real TensorFlow.js COCO-SSD neural-network person detection check on a compressed image.
 */
export async function detectHumanLocally(dataUrl) {
  try {
    const [model, img] = await Promise.all([getCocoModel(), loadImageElement(dataUrl)]);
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
  } catch (err) {
    console.warn('[localHumanDetector] failed:', err?.message || err);
    return { checked: false, hasHuman: false };
  }
}
