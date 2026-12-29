export const hashes = [
  "qEqizzeSruK6tp/aiSLfffQ5IcqEmUcdG03t6KA2tsA=",
  "Lg8I4+ur4aobrPBC7dmyPl05/byu+VyIfiVtTfy0cCM=",
  "3r4gfKrdP0BuwTWuPMkWCM9Ddw06yElAxPOXxpIALew="
];

const captcha = "https://hcaptcha.com https://*.hcaptcha.com";
const common = [
  "default-src 'self'",
  "font-src 'self' https://fonts.gstatic.com",
  "object-src 'none'",
  "base-uri 'self'",
  "frame-ancestors 'self'",
  "upgrade-insecure-requests"
];

export const productionPolicy = [
  ...common,
  "script-src 'self' https://www.googletagmanager.com https://web3forms.com " +
    captcha + hashes.map(hash => " 'sha256-" + hash + "'").join(""),
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com " + captcha,
  "img-src 'self' https://www.google-analytics.com https://www.googletagmanager.com " + captcha,
  "connect-src 'self' https://*.google-analytics.com https://*.analytics.google.com " +
    "https://www.googletagmanager.com https://api.web3forms.com " + captcha,
  "frame-src " + captcha,
  "form-action 'self' https://api.web3forms.com"
].join("; ");

export const previewPolicy = [
  ...common,
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "connect-src 'none'",
  "frame-src 'none'",
  "form-action 'none'"
].join("; ");
