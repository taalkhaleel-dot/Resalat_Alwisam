// Navbar scroll shadow
const navbar = document.getElementById('navbar');
window.addEventListener('scroll', () => {
  navbar.classList.toggle('scrolled', window.scrollY > 10);
});

// Burger menu toggle
const burger = document.getElementById('burger');
const mobileMenu = document.getElementById('mobile-menu');

burger.addEventListener('click', () => {
  burger.classList.toggle('open');
  mobileMenu.classList.toggle('open');
});

// Close mobile menu on link click
document.querySelectorAll('.mob-link, .mob-cta').forEach(link => {
  link.addEventListener('click', () => {
    burger.classList.remove('open');
    mobileMenu.classList.remove('open');
  });
});

// Active nav link on scroll
const sections = document.querySelectorAll('section[id]');
const navLinks = document.querySelectorAll('.nav-link');

const observer = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      const id = entry.target.getAttribute('id');
      navLinks.forEach(link => {
        link.classList.toggle('active', link.getAttribute('href') === '#' + id);
      });
    }
  });
}, { rootMargin: '-40% 0px -55% 0px' });

sections.forEach(section => observer.observe(section));

// Smooth scroll for all anchor links
document.querySelectorAll('a[href^="#"]').forEach(anchor => {
  anchor.addEventListener('click', function (e) {
    e.preventDefault();
    const target = document.querySelector(this.getAttribute('href'));
    if (target) {
      const offset = navbar.offsetHeight + 16;
      const top = target.getBoundingClientRect().top + window.scrollY - offset;
      window.scrollTo({ top, behavior: 'smooth' });
    }
  });
});

// =====================
// CONTACT FORM - VALIDATION + SUBMISSION
// =====================

const form = document.getElementById('contact-form');
const nameInput = document.getElementById('name');
const phoneInput = document.getElementById('phone');
const messageInput = document.getElementById('message');

const nameError = document.getElementById('name-error');
const phoneError = document.getElementById('phone-error');
const messageError = document.getElementById('message-error');
const formError = document.getElementById('form-error');

// Arabic + English letters and spaces only — no digits, symbols, or emoji
const NAME_REGEX = /^[\u0621-\u064A\u0660-\u0669a-zA-Z\s]{2,60}$/;

// Saudi mobile format: 05XXXXXXXX (10 digits) or +9665XXXXXXXX / 9665XXXXXXXX
const PHONE_REGEX = /^(05\d{8}|(?:\+?966)5\d{8})$/;

function showError(input, errorEl, message) {
  input.classList.add('invalid');
  errorEl.textContent = message;
  errorEl.classList.add('show');
}

function clearError(input, errorEl) {
  input.classList.remove('invalid');
  errorEl.textContent = '';
  errorEl.classList.remove('show');
}

function validateName() {
  const value = nameInput.value.trim();
  if (!value) {
    showError(nameInput, nameError, 'الرجاء إدخال الاسم');
    return false;
  }
  if (!NAME_REGEX.test(value)) {
    showError(nameInput, nameError, 'الاسم يجب أن يحتوي على أحرف فقط، بدون أرقام أو رموز');
    return false;
  }
  clearError(nameInput, nameError);
  return true;
}

function validatePhone() {
  const value = phoneInput.value.trim();
  if (!value) {
    showError(phoneInput, phoneError, 'الرجاء إدخال رقم التواصل');
    return false;
  }
  if (!PHONE_REGEX.test(value)) {
    showError(phoneInput, phoneError, 'الرجاء إدخال رقم جوال سعودي صحيح (05xxxxxxxx)');
    return false;
  }
  clearError(phoneInput, phoneError);
  return true;
}

function validateMessage() {
  const value = messageInput.value.trim();
  if (value.length > 1000) {
    showError(messageInput, messageError, 'الرسالة طويلة جدًا (الحد الأقصى 1000 حرف)');
    return false;
  }
  clearError(messageInput, messageError);
  return true;
}

// Live validation as the user types
nameInput.addEventListener('input', validateName);
phoneInput.addEventListener('input', validatePhone);
messageInput.addEventListener('input', validateMessage);

form.addEventListener('submit', async function (e) {
  e.preventDefault();
  formError.textContent = '';
  formError.classList.remove('show');

  const isNameValid = validateName();
  const isPhoneValid = validatePhone();
  const isMessageValid = validateMessage();

  if (!isNameValid || !isPhoneValid || !isMessageValid) {
    return;
  }

  const btn = this.querySelector('button[type="submit"]');
  const originalText = btn.textContent;
  btn.disabled = true;
  btn.textContent = 'جاري الإرسال...';

  try {
    const response = await fetch('/api/contact', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: nameInput.value.trim(),
        phone: phoneInput.value.trim(),
        message: messageInput.value.trim()
      })
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || 'حدث خطأ أثناء الإرسال');
    }

    btn.textContent = 'تم الإرسال ✓';
    btn.style.background = '#2a7a4e';
    setTimeout(() => {
      btn.textContent = originalText;
      btn.style.background = '';
      btn.disabled = false;
      form.reset();
    }, 3000);

  } catch (err) {
    formError.textContent = 'تعذر إرسال الرسالة، الرجاء المحاولة مرة أخرى أو التواصل معنا مباشرة.';
    formError.classList.add('show');
    btn.disabled = false;
    btn.textContent = originalText;
  }
});
