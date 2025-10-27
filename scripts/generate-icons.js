const sharp = require('sharp');
const fs = require('fs');
const path = require('path');

const sourceIcon = path.join(__dirname, '../assets/icon.png');
const appDir = path.join(__dirname, '../app');
const chromeExtDir = path.join(__dirname, '../extensions/chrome/icons');
const firefoxExtDir = path.join(__dirname, '../extensions/firefox/icons');

const sizes = {
  chrome: [16, 32, 48, 128],
  firefox: [16, 32, 48, 96, 128],
  app: {
    'icon.png': 512,
    'apple-icon.png': 180,
  }
};

async function generateIcons() {
  // Ensure directories exist
  fs.mkdirSync(chromeExtDir, { recursive: true });
  fs.mkdirSync(firefoxExtDir, { recursive: true });

  // Generate Chrome icons
  const chromePromises = sizes.chrome.map(size => {
    return sharp(sourceIcon)
      .resize(size, size)
      .toFile(path.join(chromeExtDir, `icon${size}.png`));
  });
  await Promise.all(chromePromises);
  console.log('Generated Chrome icons.');

  // Generate Firefox icons
  const firefoxPromises = sizes.firefox.map(size => {
    return sharp(sourceIcon)
      .resize(size, size)
      .toFile(path.join(firefoxExtDir, `icon${size}.png`));
  });
  await Promise.all(firefoxPromises);
  console.log('Generated Firefox icons.');

  // Generate App icons
  const appPromises = Object.entries(sizes.app).map(([name, size]) => {
    return sharp(sourceIcon)
      .resize(size, size)
      .toFile(path.join(appDir, name));
  });
  await Promise.all(appPromises);
  console.log('Generated App icons.');
}

generateIcons().catch(err => {
  console.error('Error generating icons:', err)
  process.exit(1);
});
