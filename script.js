"use strict";

const AUDIO_TRACKS = ["audio/nhac1.mp3"];
const AUDIO_EXTENSIONS = /\.(?:mp3|m4a|ogg|wav)$/i;
const ACCOUNT_HOLDER = "PHAM NGUYEN HAI THANH";
const audioPlayer = document.getElementById("background-audio");
const avatarWrap = document.querySelector(".avatar-wrap");
const toast = document.getElementById("toast");
const bankModal = document.getElementById("bank-modal");
const bankSheet = bankModal.querySelector(".bank-sheet");
const modalCloseButton = bankModal.querySelector(".modal-close");
const qrFrame = document.getElementById("qr-frame");
const qrImage = document.getElementById("qr-image");
const qrError = document.getElementById("qr-error");
const accountCopyButton = document.getElementById("account-copy");
const primaryBankLink = document.getElementById("primary-bank-link");
const otherBanksContainer = document.getElementById("other-banks");

const userAgent = navigator.userAgent || "";
const hasMobileUserAgent = /Android|iPhone|iPad|iPod|Mobile/i.test(userAgent);
const isIPadDesktopMode = navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1;
const isMobile = hasMobileUserAgent || isIPadDesktopMode;

const socialAppLinks = {
  discord: {
    scheme: "discord://-/users/903307064389029940",
    webUrl: "https://discord.com/users/903307064389029940"
  },
  tiktok: {
    scheme: "snssdk1233://user/profile/@haithanh.05",
    webUrl: "https://www.tiktok.com/@haithanh.05"
  },
  facebook: {
    scheme: "fb://facewebmodal/f?href=https://www.facebook.com/haithanh2505",
    webUrl: "https://www.facebook.com/haithanh2505"
  },
  zalo: {
    webUrl: "https://zalo.me/0988305473"
  },
  instagram: {
    scheme: "instagram://user?username=haithanh.05",
    webUrl: "https://www.instagram.com/haithanh.05"
  },
  locket: {
    webUrl: "https://locket.cam/haithanh.05"
  },
  youtube: {
    scheme: "vnd.youtube://www.youtube.com/@ht404notfound",
    webUrl: "https://www.youtube.com/@ht404notfound"
  }
};

const bankAccounts = {
  mb: {
    name: "MB Bank",
    bankId: "MB",
    route: "mb",
    account: "472005472005"
  },
  vcb: {
    name: "Vietcombank",
    bankId: "VCB",
    route: "vcb",
    account: "9988305473"
  }
};

const quickPayApps = [
  { name: "MB Bank", app: "mb" },
  { name: "Vietcombank", app: "vcb" },
  { name: "Techcombank", app: "tcb" },
  { name: "MoMo", app: "momo" },
  { name: "BIDV", app: "bidv" },
  { name: "VietinBank", app: "vietinbank" },
  { name: "ACB", app: "acb" }
];

let lastTrackIndex = -1;
let audioStarted = false;
let toastTimer = 0;
let activeBank = null;
let lastFocusedElement = null;
let savedPageStyles = null;
let savedScrollY = 0;

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("is-visible");
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => {
    toast.classList.remove("is-visible");
  }, 2500);
}

function copyWithTextarea(text) {
  const previousFocus = document.activeElement;
  const textArea = document.createElement("textarea");
  textArea.value = text;
  textArea.setAttribute("readonly", "");
  textArea.setAttribute("aria-hidden", "true");
  textArea.style.position = "fixed";
  textArea.style.top = "0";
  textArea.style.left = "-9999px";
  textArea.style.width = "1px";
  textArea.style.height = "1px";
  textArea.style.padding = "0";
  textArea.style.opacity = "0";
  document.body.appendChild(textArea);

  let copied = false;
  try {
    textArea.focus();
    textArea.select();
    textArea.setSelectionRange(0, textArea.value.length);
    copied = document.execCommand("copy");
  } finally {
    textArea.remove();
    if (previousFocus instanceof HTMLElement) {
      previousFocus.focus({ preventScroll: true });
    }
  }

  return copied;
}

async function copyText(text, description) {
  let copied = false;

  if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
    try {
      await navigator.clipboard.writeText(text);
      copied = true;
    } catch (error) {
      console.warn("Clipboard API không khả dụng; đang thử phương án tương thích.", error);
    }
  }

  if (!copied) {
    try {
      copied = copyWithTextarea(text);
    } catch (error) {
      console.error("Không thể sao chép nội dung.", error);
    }
  }

  if (copied) {
    showToast(`${description} đã được sao chép.`);
  } else {
    showToast("Không thể sao chép. Vui lòng thử lại.");
  }
}

function describeCopyValue(value) {
  if (value === "0988305473") return "Số điện thoại";
  if (value === "phamnguyenhaithanh4@gmail.com") return "Địa chỉ email";
  return "Username";
}

document.querySelectorAll("[data-copy]").forEach((button) => {
  button.addEventListener("click", (event) => {
    event.preventDefault();
    event.stopPropagation();
    void copyText(button.dataset.copy, describeCopyValue(button.dataset.copy));
  });
});

function openSocialApp({ scheme, webUrl }) {
  if (!isMobile) {
    window.open(webUrl, "_blank", "noopener,noreferrer");
    return;
  }

  if (!scheme) {
    window.location.href = webUrl;
    return;
  }

  let appOpened = false;
  let fallbackTimer;

  const removeAppListeners = () => {
    document.removeEventListener("visibilitychange", handleVisibilityChange);
    window.removeEventListener("pagehide", handlePageHide);
  };

  const markAppAsOpened = () => {
    appOpened = true;
    window.clearTimeout(fallbackTimer);
    removeAppListeners();
  };

  const handleVisibilityChange = () => {
    if (document.hidden) {
      markAppAsOpened();
    }
  };

  const handlePageHide = () => {
    markAppAsOpened();
  };

  document.addEventListener("visibilitychange", handleVisibilityChange);
  window.addEventListener("pagehide", handlePageHide);

  fallbackTimer = window.setTimeout(() => {
    removeAppListeners();
    if (!appOpened && !document.hidden) {
      window.location.href = webUrl;
    }
  }, 750);

  window.location.href = scheme;
}

document.querySelectorAll("[data-social-app]").forEach((link) => {
  link.addEventListener("click", (event) => {
    event.preventDefault();
    const app = socialAppLinks[link.dataset.socialApp];
    if (!app) {
      console.error(`Không tìm thấy cấu hình ứng dụng: ${link.dataset.socialApp}`);
      return;
    }

    openSocialApp(app);
  });
});

function chooseRandomTrack() {
  if (AUDIO_TRACKS.length === 0) return -1;
  if (AUDIO_TRACKS.length === 1) return 0;
  if (lastTrackIndex < 0) {
    return Math.floor(Math.random() * AUDIO_TRACKS.length);
  }

  const candidate = Math.floor(Math.random() * (AUDIO_TRACKS.length - 1));
  return candidate >= lastTrackIndex ? candidate + 1 : candidate;
}

function playNextTrack() {
  if (AUDIO_TRACKS.length === 0) return;

  const nextIndex = chooseRandomTrack();
  if (nextIndex < 0) return;

  const trackPath = AUDIO_TRACKS[nextIndex];
  if (!AUDIO_EXTENSIONS.test(trackPath)) {
    console.error(`Định dạng tệp âm thanh không được hỗ trợ: ${trackPath}`);
    return;
  }

  lastTrackIndex = nextIndex;
  audioPlayer.src = trackPath;
  const playRequest = audioPlayer.play();
  if (playRequest && typeof playRequest.then === "function") {
    playRequest.then(() => {
      if (avatarWrap) avatarWrap.classList.add("is-playing");
    }).catch((error) => {
      console.warn("Trình duyệt không cho phép phát nhạc nền.", error);
    });
  } else if (avatarWrap) {
    avatarWrap.classList.add("is-playing");
  }
}

function startAudioAfterGesture() {
  if (audioStarted) return;
  audioStarted = true;
  document.removeEventListener("pointerdown", startAudioAfterGesture);
  document.removeEventListener("touchstart", startAudioAfterGesture);
  document.removeEventListener("keydown", startAudioAfterGesture);
  document.removeEventListener("click", startAudioAfterGesture);
  playNextTrack();
}

document.addEventListener("pointerdown", startAudioAfterGesture, { passive: true });
document.addEventListener("touchstart", startAudioAfterGesture, { passive: true });
document.addEventListener("keydown", startAudioAfterGesture);
document.addEventListener("click", startAudioAfterGesture);
audioPlayer.addEventListener("ended", playNextTrack);

function buildQrUrl(bank) {
  const accountName = encodeURIComponent(ACCOUNT_HOLDER);
  return `https://img.vietqr.io/image/${bank.bankId}-${bank.account}-compact2.png?accountName=${accountName}`;
}

function buildPaymentUrl(app, bank) {
  const accountName = encodeURIComponent(ACCOUNT_HOLDER);
  return `https://dl.vietqr.io/pay?app=${encodeURIComponent(app)}&ba=${bank.account}@${bank.route}&bn=${accountName}`;
}

function updateQrStatus(isLoading) {
  qrFrame.classList.toggle("is-loading", isLoading);
}

function loadQrCode(bank) {
  updateQrStatus(true);
  qrError.hidden = true;
  qrImage.hidden = true;
  qrImage.onload = () => {
    qrError.hidden = true;
    qrImage.hidden = false;
    updateQrStatus(false);
  };
  qrImage.onerror = () => {
    qrImage.hidden = true;
    qrError.hidden = false;
    updateQrStatus(false);
  };
  qrImage.alt = `Mã QR chuyển khoản ${bank.name}, số tài khoản ${bank.account}`;
  qrImage.src = buildQrUrl(bank);

  if (qrImage.complete && qrImage.naturalWidth > 0) {
    qrImage.onload();
  }
}

function populateQuickPayLinks(bank) {
  const fragment = document.createDocumentFragment();
  quickPayApps.forEach((app) => {
    const link = document.createElement("a");
    link.className = "other-bank-link";
    link.href = buildPaymentUrl(app.app, bank);
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.textContent = app.name;
    link.setAttribute("aria-label", `Mở liên kết thanh toán ${app.name}`);
    fragment.appendChild(link);
  });
  otherBanksContainer.replaceChildren(fragment);
}

function lockPageScroll() {
  if (savedPageStyles) return;

  const bodyStyle = document.body.style;
  savedScrollY = window.scrollY;
  savedPageStyles = {
    overflow: bodyStyle.overflow,
    position: bodyStyle.position,
    top: bodyStyle.top,
    width: bodyStyle.width
  };
  bodyStyle.overflow = "hidden";
  bodyStyle.position = "fixed";
  bodyStyle.top = `-${savedScrollY}px`;
  bodyStyle.width = "100%";
}

function unlockPageScroll() {
  if (!savedPageStyles) return;

  const bodyStyle = document.body.style;
  bodyStyle.overflow = savedPageStyles.overflow;
  bodyStyle.position = savedPageStyles.position;
  bodyStyle.top = savedPageStyles.top;
  bodyStyle.width = savedPageStyles.width;
  savedPageStyles = null;
  window.scrollTo(0, savedScrollY);
}

function openBankSheet(bankKey, sourceButton) {
  const bank = bankAccounts[bankKey];
  if (!bank) {
    console.error(`Không tìm thấy thông tin ngân hàng: ${bankKey}`);
    return;
  }

  activeBank = bank;
  lastFocusedElement = sourceButton || document.activeElement;
  document.getElementById("bank-title").textContent = bank.name;
  document.getElementById("account-holder").textContent = ACCOUNT_HOLDER;
  document.getElementById("account-number").textContent = bank.account;
  document.getElementById("primary-bank-label").textContent = `Mở ứng dụng ${bank.name}`;
  primaryBankLink.href = buildPaymentUrl(bank.route, bank);

  populateQuickPayLinks(bank);
  loadQrCode(bank);
  lockPageScroll();
  bankModal.hidden = false;
  modalCloseButton.focus();
  void copyText(bank.account, "Số tài khoản");
}

function closeBankSheet() {
  if (bankModal.hidden) return;

  bankModal.hidden = true;
  activeBank = null;
  unlockPageScroll();
  if (lastFocusedElement instanceof HTMLElement) {
    lastFocusedElement.focus({ preventScroll: true });
  }
}

document.querySelectorAll("[data-bank]").forEach((button) => {
  button.addEventListener("click", () => {
    openBankSheet(button.dataset.bank, button);
  });
});

modalCloseButton.addEventListener("click", closeBankSheet);

bankModal.addEventListener("click", (event) => {
  if (event.target === bankModal) {
    closeBankSheet();
  }
});

accountCopyButton.addEventListener("click", () => {
  if (activeBank) {
    void copyText(activeBank.account, "Số tài khoản");
  }
});

function getModalFocusableElements() {
  return [...bankSheet.querySelectorAll(
    'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'
  )].filter((element) => !element.hidden && element.getClientRects().length > 0);
}

document.addEventListener("keydown", (event) => {
  if (bankModal.hidden) return;

  if (event.key === "Escape") {
    event.preventDefault();
    closeBankSheet();
    return;
  }

  if (event.key !== "Tab") return;
  const focusableElements = getModalFocusableElements();
  if (focusableElements.length === 0) {
    event.preventDefault();
    modalCloseButton.focus();
    return;
  }

  const firstElement = focusableElements[0];
  const lastElement = focusableElements[focusableElements.length - 1];
  if (event.shiftKey && document.activeElement === firstElement) {
    event.preventDefault();
    lastElement.focus();
  } else if (!event.shiftKey && document.activeElement === lastElement) {
    event.preventDefault();
    firstElement.focus();
  }
});

document.querySelectorAll(".glass-card").forEach((card) => {
  card.addEventListener("pointermove", (event) => {
    const bounds = card.getBoundingClientRect();
    card.style.setProperty("--mx", `${event.clientX - bounds.left}px`);
    card.style.setProperty("--my", `${event.clientY - bounds.top}px`);
  });
  card.addEventListener("pointerdown", (event) => {
    const bounds = card.getBoundingClientRect();
    card.style.setProperty("--mx", `${event.clientX - bounds.left}px`);
    card.style.setProperty("--my", `${event.clientY - bounds.top}px`);
  });
});

const backgroundCanvas = document.getElementById("bg-canvas");
const backgroundContext = backgroundCanvas.getContext("2d");

if (backgroundContext) {
  const bokehPalette = [
    { red: 56, green: 189, blue: 248, alpha: 0.11 },
    { red: 20, green: 184, blue: 166, alpha: 0.09 },
    { red: 224, green: 242, blue: 254, alpha: 0.07 }
  ];
  const bokehParticles = [];
  const snowParticles = [];
  let canvasWidth = 0;
  let canvasHeight = 0;
  let canvasScale = 1;
  let animationFrameId = 0;
  let previousFrameTime = 0;
  const shootingStars = [];
  let openingStarShown = false;
  let recurringShootingStarCount = 0;
  let nextShootingStarTime = 0;

  function randomBetween(minimum, maximum) {
    return minimum + Math.random() * (maximum - minimum);
  }

  function createBokehParticles() {
    bokehParticles.length = 0;

    for (let index = 0; index < 13; index += 1) {
      const direction = randomBetween(0, Math.PI * 2);
      const speed = randomBetween(0.15, 0.35);
      bokehParticles.push({
        x: randomBetween(0, canvasWidth),
        y: randomBetween(0, canvasHeight),
        radius: randomBetween(45, 110),
        velocityX: Math.cos(direction) * speed,
        velocityY: Math.sin(direction) * speed,
        color: bokehPalette[Math.floor(Math.random() * bokehPalette.length)]
      });
    }
  }

  function createSnowParticles() {
    snowParticles.length = 0;

    for (let index = 0; index < 28; index += 1) {
      snowParticles.push({
        x: randomBetween(0, canvasWidth),
        y: randomBetween(0, canvasHeight),
        radius: randomBetween(1, 2.4),
        fallSpeed: randomBetween(0.35, 0.9),
        swayAmplitude: randomBetween(5, 18),
        swayFrequency: randomBetween(0.0007, 0.0013),
        phase: randomBetween(0, Math.PI * 2),
        opacity: randomBetween(0.45, 0.85)
      });
    }
  }

  function resizeBackgroundCanvas() {
    canvasScale = Math.max(1, window.devicePixelRatio || 1);
    canvasWidth = window.innerWidth;
    canvasHeight = window.innerHeight;
    backgroundCanvas.width = Math.round(canvasWidth * canvasScale);
    backgroundCanvas.height = Math.round(canvasHeight * canvasScale);
    backgroundContext.setTransform(canvasScale, 0, 0, canvasScale, 0, 0);
    createBokehParticles();
    createSnowParticles();
  }

  function drawBokehParticle(particle, frameScale) {
    particle.x += particle.velocityX * frameScale;
    particle.y += particle.velocityY * frameScale;

    if (particle.x < -particle.radius) particle.x = canvasWidth + particle.radius;
    if (particle.x > canvasWidth + particle.radius) particle.x = -particle.radius;
    if (particle.y < -particle.radius) particle.y = canvasHeight + particle.radius;
    if (particle.y > canvasHeight + particle.radius) particle.y = -particle.radius;

    const glow = backgroundContext.createRadialGradient(
      particle.x,
      particle.y,
      0,
      particle.x,
      particle.y,
      particle.radius
    );
    glow.addColorStop(
      0,
      `rgba(${particle.color.red}, ${particle.color.green}, ${particle.color.blue}, ${particle.color.alpha})`
    );
    glow.addColorStop(
      1,
      `rgba(${particle.color.red}, ${particle.color.green}, ${particle.color.blue}, 0)`
    );

    backgroundContext.fillStyle = glow;
    backgroundContext.beginPath();
    backgroundContext.arc(particle.x, particle.y, particle.radius, 0, Math.PI * 2);
    backgroundContext.fill();
  }

  function drawSnowParticle(particle, currentTime, frameScale) {
    particle.y += particle.fallSpeed * frameScale;
    if (particle.y - particle.radius > canvasHeight) {
      particle.y = -particle.radius;
      particle.x = randomBetween(0, canvasWidth);
    }

    const snowX = particle.x +
      Math.sin(currentTime * particle.swayFrequency + particle.phase) * particle.swayAmplitude;
    backgroundContext.fillStyle = `rgba(240, 249, 255, ${particle.opacity})`;
    backgroundContext.beginPath();
    backgroundContext.arc(snowX, particle.y, particle.radius, 0, Math.PI * 2);
    backgroundContext.fill();
  }

  function createShootingStar(currentTime, options = {}) {
    const scale = options.scale || 1;
    const angle = (randomBetween(138, 152) * Math.PI) / 180;
    const speed = randomBetween(8, 11);

    return {
      x: Number.isFinite(options.x)
        ? options.x
        : randomBetween(canvasWidth * 0.68, canvasWidth + 80),
      y: Number.isFinite(options.y)
        ? options.y
        : randomBetween(-30, canvasHeight * 0.34),
      velocityX: Math.cos(angle) * speed,
      velocityY: Math.sin(angle) * speed,
      trailLength: randomBetween(120, 160) * scale,
      radius: 2 * scale,
      startedAt: currentTime + (options.startDelay || 0),
      duration: randomBetween(1450, 1750)
    };
  }

  function startScheduledShootingStar(currentTime) {
    shootingStars.push(createShootingStar(currentTime));

    if (openingStarShown) {
      recurringShootingStarCount += 1;
      if (recurringShootingStarCount % 3 === 0) {
        shootingStars.push(createShootingStar(currentTime, {
          startDelay: 350,
          scale: 0.68
        }));
      }
    } else {
      openingStarShown = true;
    }

    nextShootingStarTime = currentTime + randomBetween(3000, 4500);
  }

  function drawShootingStar(currentTime, frameScale) {
    if (currentTime >= nextShootingStarTime) {
      startScheduledShootingStar(currentTime);
    }

    for (let index = shootingStars.length - 1; index >= 0; index -= 1) {
      const star = shootingStars[index];
      const age = currentTime - star.startedAt;
      if (age < 0) continue;
      if (age >= star.duration) {
        shootingStars.splice(index, 1);
        continue;
      }

      star.x += star.velocityX * frameScale;
      star.y += star.velocityY * frameScale;

      const directionLength = Math.hypot(star.velocityX, star.velocityY);
      const tailX = star.x - (star.velocityX / directionLength) * star.trailLength;
      const tailY = star.y - (star.velocityY / directionLength) * star.trailLength;
      const fadeIn = Math.min(1, age / 100);
      const fadeOut = Math.min(1, (star.duration - age) / 260);
      const opacity = fadeIn * fadeOut;

      const trail = backgroundContext.createLinearGradient(star.x, star.y, tailX, tailY);
      trail.addColorStop(0, "rgba(255, 255, 255, 0.85)");
      trail.addColorStop(0.34, "rgba(224, 242, 254, 0.72)");
      trail.addColorStop(0.7, "rgba(56, 189, 248, 0.45)");
      trail.addColorStop(1, "rgba(56, 189, 248, 0)");

      backgroundContext.save();
      backgroundContext.globalAlpha = opacity;
      backgroundContext.lineWidth = 1.8;
      backgroundContext.lineCap = "round";
      backgroundContext.strokeStyle = trail;
      backgroundContext.beginPath();
      backgroundContext.moveTo(star.x, star.y);
      backgroundContext.lineTo(tailX, tailY);
      backgroundContext.stroke();

      backgroundContext.shadowBlur = 10;
      backgroundContext.shadowColor = "rgba(255, 255, 255, 0.85)";
      backgroundContext.fillStyle = "rgba(255, 255, 255, 0.96)";
      backgroundContext.beginPath();
      backgroundContext.arc(star.x, star.y, star.radius, 0, Math.PI * 2);
      backgroundContext.fill();
      backgroundContext.restore();
    }
  }

  document.addEventListener("pointerdown", (event) => {
    if (!(event.target instanceof Element)) return;
    if (event.target.closest(
      ".glass-card, .bank-card, .copy-btn, .qr-modal, #bank-modal, .modal-backdrop, .bank-sheet, .profile-card, .group-title, .page-footer"
    )) {
      return;
    }

    shootingStars.push(createShootingStar(performance.now(), {
      scale: 0.88,
      x: event.clientX + randomBetween(12, 28),
      y: event.clientY - randomBetween(8, 24)
    }));
  });

  function renderBackground(currentTime) {
    animationFrameId = 0;
    if (document.hidden) return;

    const frameScale = previousFrameTime
      ? Math.min((currentTime - previousFrameTime) / (1000 / 60), 2)
      : 1;
    previousFrameTime = currentTime;
    backgroundContext.clearRect(0, 0, canvasWidth, canvasHeight);

    bokehParticles.forEach((particle) => drawBokehParticle(particle, frameScale));
    snowParticles.forEach((particle) => drawSnowParticle(particle, currentTime, frameScale));
    drawShootingStar(currentTime, frameScale);
    animationFrameId = window.requestAnimationFrame(renderBackground);
  }

  function startBackgroundAnimation() {
    if (!document.hidden && animationFrameId === 0) {
      previousFrameTime = 0;
      animationFrameId = window.requestAnimationFrame(renderBackground);
    }
  }

  function stopBackgroundAnimation() {
    if (animationFrameId !== 0) {
      window.cancelAnimationFrame(animationFrameId);
      animationFrameId = 0;
    }
    previousFrameTime = 0;
  }

  resizeBackgroundCanvas();
  nextShootingStarTime = performance.now() + 900;
  window.addEventListener("resize", resizeBackgroundCanvas, { passive: true });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      stopBackgroundAnimation();
    } else {
      startBackgroundAnimation();
    }
  });
  startBackgroundAnimation();
}
