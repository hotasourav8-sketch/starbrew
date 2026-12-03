const MEMBERS_KEY = "starbrew_members_v1";
const ACTIVE_PHONE_KEY = "starbrew_active_phone_v1";

export const MAX_POINTS = 5;

export function normalizePhone(rawPhone) {
  return String(rawPhone || "").replace(/\D/g, "");
}

export function validateMemberInput(name, phone) {
  const cleanName = String(name || "").trim();
  const normalized = normalizePhone(phone);

  if (cleanName.length < 2) {
    return { valid: false, error: "Please enter your full name (at least 2 characters)." };
  }
  if (normalized.length < 7 || normalized.length > 15) {
    return { valid: false, error: "Please enter a valid phone number (7–15 digits)." };
  }
  return { valid: true, cleanName, normalized, displayPhone: String(phone).trim() };
}

function readMembersMap() {
  try {
    const raw = localStorage.getItem(MEMBERS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

function writeMembersMap(map) {
  localStorage.setItem(MEMBERS_KEY, JSON.stringify(map));
}

export function getActivePhone() {
  try {
    return localStorage.getItem(ACTIVE_PHONE_KEY) || "";
  } catch {
    return "";
  }
}

export function setActivePhone(normalizedPhone) {
  if (!normalizedPhone) {
    localStorage.removeItem(ACTIVE_PHONE_KEY);
  } else {
    localStorage.setItem(ACTIVE_PHONE_KEY, normalizedPhone);
  }
}

export function getAllMembers() {
  const map = readMembersMap();
  return Object.values(map).sort((a, b) => {
    const aTime = a.updatedAt || a.createdAt || "";
    const bTime = b.updatedAt || b.createdAt || "";
    return bTime.localeCompare(aTime);
  });
}

export function getActiveMember() {
  const active = getActivePhone();
  if (!active) return null;
  const map = readMembersMap();
  return map[active] || null;
}

function createActivityEntry(message) {
  return {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    message,
    timestamp: new Date().toISOString(),
  };
}

export function registerOrSwitchMember(name, phone) {
  const check = validateMemberInput(name, phone);
  if (!check.valid) {
    return { ok: false, error: check.error };
  }

  const map = readMembersMap();
  const existing = map[check.normalized];
  const now = new Date().toISOString();

  if (existing) {
    existing.updatedAt = now;
    map[check.normalized] = existing;
    writeMembersMap(map);
    setActivePhone(check.normalized);
    return { ok: true, member: existing, isNew: false };
  }

  const newMember = {
    name: check.cleanName,
    phone: check.displayPhone,
    normalizedPhone: check.normalized,
    points: 1,
    createdAt: now,
    updatedAt: now,
    latestVoucher: null,
    activity: [createActivityEntry("Registered — 1st welcome point awarded")],
  };

  map[check.normalized] = newMember;
  writeMembersMap(map);
  setActivePhone(check.normalized);
  return { ok: true, member: newMember, isNew: true };
}

export function switchToMember(normalizedPhone) {
  const map = readMembersMap();
  const member = map[normalizedPhone];
  if (!member) return null;
  member.updatedAt = new Date().toISOString();
  map[normalizedPhone] = member;
  writeMembersMap(map);
  setActivePhone(normalizedPhone);
  return member;
}

export function awardBillPoint(normalizedPhone) {
  const map = readMembersMap();
  const member = map[normalizedPhone];
  if (!member) {
    return { ok: false, error: "No active member found." };
  }
  if (member.points >= MAX_POINTS) {
    return { ok: false, error: "You already have 5 / 5 points. Claim a reward first!" };
  }

  member.points = Math.min(MAX_POINTS, member.points + 1);
  member.updatedAt = new Date().toISOString();
  member.activity.unshift(
    createActivityEntry(`Bill stamped — +1 loyalty point (${member.points} / ${MAX_POINTS})`)
  );

  map[normalizedPhone] = member;
  writeMembersMap(map);
  return { ok: true, member };
}

export function redeemMemberReward(normalizedPhone, rewardType) {
  const map = readMembersMap();
  const member = map[normalizedPhone];
  if (!member) {
    return { ok: false, error: "No active member found." };
  }
  if (member.points < MAX_POINTS) {
    return { ok: false, error: "Collect 5 / 5 points before redeeming a reward." };
  }

  const suffix = Math.floor(1000 + Math.random() * 9000);
  const isDiscount = rewardType === "discount20";
  const code = isDiscount ? `SB-20OFF-${suffix}` : `SB-FREECOF-${suffix}`;
  const rewardLabel = isDiscount ? "20% Discount" : "Any Free Coffee";
  const now = new Date().toISOString();

  const voucher = {
    code,
    rewardLabel,
    createdAt: now,
  };

  member.points = 0;
  member.latestVoucher = voucher;
  member.updatedAt = now;
  member.activity.unshift(
    createActivityEntry(`Redeemed ${rewardLabel} (${code}) — pass reset to 0 / ${MAX_POINTS}`)
  );

  map[normalizedPhone] = member;
  writeMembersMap(map);
  return { ok: true, member, voucher };
}
