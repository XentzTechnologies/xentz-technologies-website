(() => {
  const form = document.querySelector('form[action="https://api.web3forms.com/submit"]');
  const response = () => form.querySelector('textarea[name="h-captcha-response"]');

  // hCaptcha calls this by name when the response expires.
  window.onContactCaptchaExpired = () => {
    const token = response();
    if (token) token.value = '';
  };

  form.addEventListener('submit', (event) => {
    if (!response()?.value.trim()) {
      event.preventDefault();
      alert('Please check "I am human" before submitting. If your verification expired, please try again.');
    }
  });
})();
