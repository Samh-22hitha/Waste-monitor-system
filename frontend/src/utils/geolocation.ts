export interface LiveLocationResult {
  latitude: number;
  longitude: number;
  label: string;
}

export function getLiveLocation(): Promise<LiveLocationResult> {
  return new Promise((resolve, reject) => {
    if (!('geolocation' in navigator)) {
      reject(new Error('Geolocation is not supported by this browser.'));
      return;
    }

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const latitude = Number(position.coords.latitude.toFixed(6));
        const longitude = Number(position.coords.longitude.toFixed(6));
        const fallbackLabel = `GPS: ${latitude.toFixed(5)}, ${longitude.toFixed(5)}`;

        try {
          const controller = new AbortController();
          const timer = window.setTimeout(() => controller.abort(), 3000);
          const res = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${latitude}&lon=${longitude}`,
            { signal: controller.signal },
          );
          window.clearTimeout(timer);
          if (res.ok) {
            const data = (await res.json()) as { display_name?: string };
            if (data.display_name) {
              resolve({
                latitude,
                longitude,
                label: data.display_name.slice(0, 240),
              });
              return;
            }
          }
        } catch {
          // Offline or reverse geocode unavailable; fall back to coordinates
        }

        resolve({ latitude, longitude, label: fallbackLabel });
      },
      (err) => {
        if (err.code === err.PERMISSION_DENIED) {
          reject(
            new Error(
              'Location permission was denied. Please allow location access in your browser.',
            ),
          );
        } else if (err.code === err.TIMEOUT) {
          reject(new Error('Location request timed out. Please try again.'));
        } else {
          reject(new Error('Unable to determine your live location.'));
        }
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 30000,
      },
    );
  });
}
