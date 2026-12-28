export const pages = [
  "index.html",
  "about/index.html",
  "backup-disaster-recovery-dallas/index.html",
  "cybersecurity-assessment/index.html",
  "cybersecurity-services-dallas/index.html",
  "it-consulting-dallas/index.html",
  "managed-it-services-dallas/index.html",
  "microsoft-365-support-dallas/index.html",
  "network-management-dallas/index.html",
  "thank-you.html"
];

export const files = [
  ...pages,
  "sitemap.xml",
  "site.webmanifest",
  "ca30f1a3965c48d4a14e3ef331a62eea.txt",
  "favicon.ico",
  "favicon.png",
  "assets/analytics.js",
  "assets/contact-captcha.js",
  "assets/site-navigation.js",
  "assets/styles.css",
  "assets/logo.png",
  "assets/logo.svg",
  "assets/android-chrome-192x192.png",
  "assets/android-chrome-512x512.png",
  "assets/apple-touch-icon.png",
  "assets/favicon-16x16.png",
  "assets/favicon-32x32.png",
  "assets/favicon-96x96.png",
  "assets/favicon.png",
  "assets/web-app-manifest-192x192.png",
  "assets/web-app-manifest-512x512.png"
];

export const previewFiles = files.filter(file =>
  !["assets/analytics.js", "assets/contact-captcha.js"].includes(file)
);
