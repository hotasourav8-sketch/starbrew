import {
  getActiveMember,
  getAllMembers,
  registerOrSwitchMember,
  switchToMember,
  awardBillPoint,
  redeemMemberReward,
} from "./storage.js";
import { initSplash } from "./splash.js";
import { createCameraController } from "./camera.js";
import { createUI } from "./ui.js";

const els = {
  splashOverlay: document.getElementById("splash-overlay"),
  enterLoungeBtn: document.getElementById("enter-lounge-btn"),
  replayIntroBtn: document.getElementById("replay-intro-btn"),

  statusBanner: document.getElementById("status-banner"),
  statusBannerText: document.getElementById("status-banner-text"),

  authCard: document.getElementById("auth-card"),
  memberForm: document.getElementById("member-form"),
  memberNameInput: document.getElementById("member-name"),
  memberPhoneInput: document.getElementById("member-phone"),
  formError: document.getElementById("form-error"),
  savedMembersWrap: document.getElementById("saved-members-wrap"),
  savedMembersList: document.getElementById("saved-members-list"),

  passCard: document.getElementById("pass-card"),
  activeMemberName: document.getElementById("active-member-name"),
  activeMemberPhone: document.getElementById("active-member-phone"),
  switchMemberBtn: document.getElementById("switch-member-btn"),
  pointsBadge: document.getElementById("points-badge"),
  stampsGrid: document.getElementById("stamps-grid"),
  stampProgressNote: document.getElementById("stamp-progress-note"),
  rewardPanel: document.getElementById("reward-panel"),
  claimDiscountBtn: document.getElementById("claim-discount-btn"),
  claimCoffeeBtn: document.getElementById("claim-coffee-btn"),
  voucherBox: document.getElementById("voucher-box"),
  voucherCode: document.getElementById("voucher-code"),
  copyVoucherBtn: document.getElementById("copy-voucher-btn"),
  voucherMeta: document.getElementById("voucher-meta"),

  billFileInput: document.getElementById("bill-file-input"),
  openCameraBtn: document.getElementById("open-camera-btn"),
  cameraFeedback: document.getElementById("camera-feedback"),
  cameraStage: document.getElementById("camera-stage"),
  cameraVideo: document.getElementById("camera-video"),
  capturePhotoBtn: document.getElementById("capture-photo-btn"),
  closeCameraBtn: document.getElementById("close-camera-btn"),
  billPreviewWrap: document.getElementById("bill-preview-wrap"),
  billPreviewName: document.getElementById("bill-preview-name"),
  billPreviewImg: document.getElementById("bill-preview-img"),
  clearBillBtn: document.getElementById("clear-bill-btn"),
  markPointBtn: document.getElementById("mark-point-btn"),

  activityList: document.getElementById("activity-list"),
  activityEmpty: document.getElementById("activity-empty"),
};

const state = {
  activeMember: getActiveMember(),
  isSwitching: false,
  billImage: null,
};

const ui = createUI(els);

initSplash({
  overlayEl: els.splashOverlay,
  enterBtnEl: els.enterLoungeBtn,
  replayBtnEl: els.replayIntroBtn,
});

const camera = createCameraController({
  fileInputEl: els.billFileInput,
  openCameraBtnEl: els.openCameraBtn,
  cameraStageEl: els.cameraStage,
  videoEl: els.cameraVideo,
  captureBtnEl: els.capturePhotoBtn,
  closeCameraBtnEl: els.closeCameraBtn,
  feedbackEl: els.cameraFeedback,
  onBillImageReady(billImage) {
    state.billImage = billImage;
    ui.setBillPreview(billImage);
    syncView();
    if (!state.activeMember) {
      ui.showStatus("Bill ready! Sign in or register to mark your point.", "warning");
    } else if (state.activeMember.points >= 5) {
      ui.showStatus("Pass is full (5 / 5). Claim your reward before adding more points.", "warning");
    } else {
      ui.showStatus("Receipt loaded — tap \"Mark Loyalty Point From Bill\".", "success");
    }
  },
  onStatus(msg, tone) {
    ui.showStatus(msg, tone);
  },
});

function syncView() {
  ui.renderMemberState({
    activeMember: state.activeMember,
    isSwitching: state.isSwitching,
    allMembers: getAllMembers(),
    hasBillImage: Boolean(state.billImage),
    onSelectMember(normalizedPhone) {
      camera.stopStream();
      const member = switchToMember(normalizedPhone);
      if (member) {
        state.activeMember = member;
        state.isSwitching = false;
        ui.setFormError("");
        syncView();
        ui.showStatus(`Welcome back, ${member.name} (${member.points} / 5 pts).`, "success");
      }
    },
  });
}

function clearBillSelection() {
  state.billImage = null;
  camera.clearInput();
  ui.setBillPreview(null);
}

els.memberForm.addEventListener("submit", (event) => {
  event.preventDefault();
  ui.setFormError("");

  const result = registerOrSwitchMember(
    els.memberNameInput.value,
    els.memberPhoneInput.value
  );

  if (!result.ok) {
    ui.setFormError(result.error);
    return;
  }

  state.activeMember = result.member;
  state.isSwitching = false;
  els.memberForm.reset();
  syncView();

  if (result.isNew) {
    ui.showStatus(
      `Welcome ${result.member.name}! 1st welcome point awarded (1 / 5).`,
      "success"
    );
  } else {
    ui.showStatus(
      `Signed in as ${result.member.name} (${result.member.points} / 5 pts).`,
      "success"
    );
  }
});

els.switchMemberBtn.addEventListener("click", () => {
  camera.stopStream();
  state.isSwitching = true;
  ui.setFormError("");
  syncView();
  els.memberNameInput.focus();
});

els.clearBillBtn.addEventListener("click", () => {
  clearBillSelection();
  syncView();
});

els.markPointBtn.addEventListener("click", () => {
  if (!state.activeMember || !state.billImage) return;

  const result = awardBillPoint(state.activeMember.normalizedPhone);
  if (!result.ok) {
    ui.showStatus(result.error, "warning");
    return;
  }

  state.activeMember = result.member;
  clearBillSelection();
  syncView();

  if (result.member.points >= 5) {
    ui.showStatus("5 / 5 stamps earned! Choose your reward now.", "success");
  } else {
    ui.showStatus(`Point added! ${result.member.points} / 5 stamps earned.`, "success");
  }
});

function handleRedeem(rewardType) {
  if (!state.activeMember) return;
  const result = redeemMemberReward(state.activeMember.normalizedPhone, rewardType);
  if (!result.ok) {
    ui.showStatus(result.error, "warning");
    return;
  }

  state.activeMember = result.member;
  syncView();
  ui.showStatus(
    `Voucher ${result.voucher.code} ready! Pass reset to 0 / 5.`,
    "success"
  );
}

els.claimDiscountBtn.addEventListener("click", () => handleRedeem("discount20"));
els.claimCoffeeBtn.addEventListener("click", () => handleRedeem("freeCoffee"));

els.copyVoucherBtn.addEventListener("click", async () => {
  const code = els.voucherCode.textContent.trim();
  if (!code) return;

  try {
    await navigator.clipboard.writeText(code);
    ui.showStatus(`Copied ${code} to clipboard.`, "success");
  } catch {
    ui.showStatus(`Show code ${code} to your barista.`, "info");
  }
});

// Initial render
syncView();
