import sharp from 'sharp';

/** JPEG 2400×1200 dengan EXIF berisi GPS (EC-14) untuk menguji pembersihan metadata. */
export const jpegWithGps = () =>
  sharp({ create: { width: 2400, height: 1200, channels: 3, background: '#3366aa' } })
    .withExif({
      IFD0: { Make: 'TestCam' },
      IFD3: { GPSLatitudeRef: 'S', GPSLatitude: '7/1 20/1 0/1' },
    })
    .jpeg()
    .toBuffer();

export const pngImage = () =>
  sharp({ create: { width: 300, height: 200, channels: 4, background: '#ffffff' } })
    .png()
    .toBuffer();

/** Berkas teks yang menyamar sebagai .jpg (ekstensi palsu). */
export const fakeJpeg = () => Buffer.from('ini bukan gambar, hanya teks berekstensi jpg');
