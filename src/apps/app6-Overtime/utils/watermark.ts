/**
 * Utility to process captured camera photo, scale it, and stamp
 * immutable date, time, staff name, employee ID, and action watermark onto the canvas.
 */
export async function stampWatermarkOnPhoto(
  fileOrBase64: File | string,
  meta: {
    staffName: string;
    employeeId: string;
    type: 'CLOCK IN' | 'CLOCK OUT';
    timestamp?: number;
  }
): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';

    img.onload = () => {
      try {
        const MAX_WIDTH = 1280;
        const MAX_HEIGHT = 1280;
        let width = img.width;
        let height = img.height;

        if (width > height) {
          if (width > MAX_WIDTH) {
            height = Math.round((height * MAX_WIDTH) / width);
            width = MAX_WIDTH;
          }
        } else {
          if (height > MAX_HEIGHT) {
            width = Math.round((width * MAX_HEIGHT) / height);
            height = MAX_HEIGHT;
          }
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');

        if (!ctx) {
          reject(new Error('Canvas context unavailable'));
          return;
        }

        // 1. Draw scaled original image
        ctx.drawImage(img, 0, 0, width, height);

        // 2. Format Date and Time
        const dateObj = new Date(meta.timestamp || Date.now());
        const day = String(dateObj.getDate()).padStart(2, '0');
        const month = String(dateObj.getMonth() + 1).padStart(2, '0');
        const year = dateObj.getFullYear();
        const hours = String(dateObj.getHours()).padStart(2, '0');
        const minutes = String(dateObj.getMinutes()).padStart(2, '0');
        const seconds = String(dateObj.getSeconds()).padStart(2, '0');
        const dateStr = `${day}/${month}/${year}`;
        const timeStr = `${hours}:${minutes}:${seconds}`;

        // 3. Draw Watermark Bottom Bar
        const barHeight = Math.max(90, Math.round(height * 0.13));
        const barY = height - barHeight;

        // Gradient dark overlay
        const gradient = ctx.createLinearGradient(0, barY, 0, height);
        gradient.addColorStop(0, 'rgba(0, 0, 0, 0.65)');
        gradient.addColorStop(1, 'rgba(0, 0, 0, 0.92)');
        ctx.fillStyle = gradient;
        ctx.fillRect(0, barY, width, barHeight);

        // Top border accent for watermark bar
        ctx.fillStyle = meta.type === 'CLOCK IN' ? '#3B82F6' : '#10B981';
        ctx.fillRect(0, barY, width, Math.max(3, Math.round(barHeight * 0.04)));

        // Text typography sizing
        const primaryFontSize = Math.max(16, Math.round(barHeight * 0.28));
        const subFontSize = Math.max(12, Math.round(barHeight * 0.20));

        // Line 1: Timestamp & Tag
        ctx.font = `bold ${primaryFontSize}px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`;
        ctx.fillStyle = '#FDE047'; // Bright yellow
        const timeText = `⏱ ${dateStr} ${timeStr}`;
        ctx.fillText(timeText, 20, barY + primaryFontSize + 14);

        // Badge pill on right side
        const badgeText = meta.type === 'CLOCK IN' ? '● CLOCK IN' : '✓ CLOCK OUT';
        ctx.font = `bold ${subFontSize}px sans-serif`;
        const badgeWidth = ctx.measureText(badgeText).width + 24;
        const badgeX = width - badgeWidth - 20;
        const badgeY = barY + 12;
        const badgeH = subFontSize + 10;

        ctx.fillStyle = meta.type === 'CLOCK IN' ? '#2563EB' : '#059669';
        ctx.beginPath();
        ctx.roundRect(badgeX, badgeY, badgeWidth, badgeH, 6);
        ctx.fill();

        ctx.fillStyle = '#FFFFFF';
        ctx.fillText(badgeText, badgeX + 12, badgeY + subFontSize + 2);

        // Line 2: Staff Name & Employee ID
        ctx.font = `${subFontSize}px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`;
        ctx.fillStyle = '#FFFFFF';
        const staffInfo = `👤 Staff: ${meta.staffName} (${meta.employeeId})`;
        ctx.fillText(staffInfo, 20, barY + primaryFontSize + subFontSize + 26);

        // 4. Output as compressed JPEG data URL
        const dataUrl = canvas.toDataURL('image/jpeg', 0.82);
        resolve(dataUrl);
      } catch (err) {
        reject(err);
      }
    };

    img.onerror = () => {
      reject(new Error('Failed to load image for watermarking'));
    };

    if (typeof fileOrBase64 === 'string') {
      img.src = fileOrBase64;
    } else {
      const reader = new FileReader();
      reader.onload = () => {
        img.src = reader.result as string;
      };
      reader.onerror = reject;
      reader.readAsDataURL(fileOrBase64);
    }
  });
}
