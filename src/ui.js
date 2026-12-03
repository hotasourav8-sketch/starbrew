import { MAX_POINTS } from "./storage.js";

function formatTimestamp(iso) {
  try {
    const date = new Date(iso);
    return date.toLocaleString(undefined, {
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
    });
  } catch {
    return "";
  }
}

export function createUI(els) {
  let statusTimer = null;

  function showStatus(message, tone = "info") {
    if (statusTimer) {
      clearTimeout(statusTimer);
      statusTimer = null;
    }

    els.statusBanner.className = "status-banner";
    if (tone === "success") els.statusBanner.classList.add("is-success");
    if (tone === "warning") els.statusBanner.classList.add("is-warning");
    if (tone === "error") els.statusBanner.classList.add("is-error");

    els.statusBannerText.textContent = message;
    els.statusBanner.hidden = false;

    requestAnimationFrame(() => {
      els.statusBanner.classList.add("is-visible");
    });

    statusTimer = window.setTimeout(() => {
      els.statusBanner.classList.remove("is-visible");
      window.setTimeout(() => {
        if (!els.statusBanner.classList.contains("is-visible")) {
          els.statusBanner.hidden = true;
        }
      }, 220);
    }, 3600);
  }

  function setFormError(message) {
    if (!message) {
      els.formError.hidden = true;
      els.formError.textContent = "";
      return;
    }
    els.formError.textContent = message;
    els.formError.hidden = false;
  }

  function renderSavedMembers(members, onSelectMember) {
    if (!members.length) {
      els.savedMembersWrap.hidden = true;
      els.savedMembersList.innerHTML = "";
      return;
    }

    els.savedMembersWrap.hidden = false;
    els.savedMembersList.innerHTML = "";

    members.forEach((m) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "member-pill-btn";
      btn.innerHTML = `
        <span class="member-pill-info">
          <span class="member-pill-name"></span>
          <span class="member-pill-phone tabular-nums"></span>
        </span>
        <span class="member-pill-pts tabular-nums"></span>
      `;
      btn.querySelector(".member-pill-name").textContent = m.name;
      btn.querySelector(".member-pill-phone").textContent = m.phone;
      btn.querySelector(".member-pill-pts").textContent = `${m.points} / ${MAX_POINTS} pts`;
      btn.addEventListener("click", () => onSelectMember(m.normalizedPhone));
      els.savedMembersList.appendChild(btn);
    });
  }

  function renderStamps(points) {
    els.stampsGrid.innerHTML = "";
    for (let i = 1; i <= MAX_POINTS; i += 1) {
      const filled = i <= points;
      const slot = document.createElement("div");
      slot.className = `stamp-slot${filled ? " is-filled" : ""}`;
      slot.setAttribute("aria-label", `Stamp ${i} ${filled ? "earned" : "empty"}`);

      const icon = document.createElement("span");
      icon.className = "stamp-icon";
      icon.textContent = filled ? "☕" : "○";

      const num = document.createElement("span");
      num.className = "stamp-num tabular-nums";
      num.textContent = `#${i}`;

      slot.append(icon, num);
      els.stampsGrid.appendChild(slot);
    }
  }

  function renderActivity(member) {
    els.activityList.innerHTML = "";
    if (!member || !member.activity || !member.activity.length) {
      els.activityEmpty.hidden = false;
      return;
    }

    els.activityEmpty.hidden = true;
    member.activity.forEach((entry) => {
      const li = document.createElement("li");
      li.className = "activity-item";

      const text = document.createElement("p");
      text.className = "activity-text";
      text.textContent = entry.message;

      const time = document.createElement("span");
      time.className = "activity-time tabular-nums";
      time.textContent = formatTimestamp(entry.timestamp);

      li.append(text, time);
      els.activityList.appendChild(li);
    });
  }

  function renderMemberState({ activeMember, isSwitching, allMembers, hasBillImage, onSelectMember }) {
    const showAuth = !activeMember || isSwitching;
    els.authCard.hidden = !showAuth;
    els.passCard.hidden = !activeMember || isSwitching;

    renderSavedMembers(allMembers, onSelectMember);

    if (activeMember && !isSwitching) {
      els.activeMemberName.textContent = activeMember.name;
      els.activeMemberPhone.textContent = activeMember.phone;

      const pts = activeMember.points;
      els.pointsBadge.textContent = `${pts} / ${MAX_POINTS} Points`;
      els.pointsBadge.classList.toggle("is-full", pts >= MAX_POINTS);

      renderStamps(pts);

      const remaining = Math.max(0, MAX_POINTS - pts);
      if (remaining === 0) {
        els.stampProgressNote.innerHTML =
          "<strong>5 / 5 reached!</strong> Choose your reward below to generate a voucher.";
      } else {
        const plural = remaining === 1 ? "stamp" : "stamps";
        els.stampProgressNote.innerHTML = `<strong>${remaining} more ${plural}</strong> until 20% off or any free coffee.`;
      }

      els.rewardPanel.hidden = pts < MAX_POINTS;

      if (activeMember.latestVoucher) {
        els.voucherBox.hidden = false;
        els.voucherCode.textContent = activeMember.latestVoucher.code;
        els.voucherMeta.textContent = `${activeMember.latestVoucher.rewardLabel} • Issued ${formatTimestamp(
          activeMember.latestVoucher.createdAt
        )}`;
      } else {
        els.voucherBox.hidden = true;
      }
    }

    renderActivity(activeMember);

    const canMarkPoint = Boolean(activeMember && hasBillImage && activeMember.points < MAX_POINTS);
    els.markPointBtn.disabled = !canMarkPoint;
  }

  function setBillPreview(billImage) {
    if (!billImage) {
      els.billPreviewWrap.hidden = true;
      els.billPreviewImg.removeAttribute("src");
      els.billPreviewName.textContent = "Receipt ready";
      return;
    }

    els.billPreviewImg.src = billImage.dataUrl;
    els.billPreviewName.textContent = billImage.label || "Receipt ready";
    els.billPreviewWrap.hidden = false;
  }

  return {
    showStatus,
    setFormError,
    renderMemberState,
    setBillPreview,
  };
}
