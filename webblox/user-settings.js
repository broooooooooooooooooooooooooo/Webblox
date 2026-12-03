// Roblox user customization panels for Webblox:
// - Avatar Editor (V4 API + V1/V2 fallback, outfits, skin colors, R6/R15, scales, inventory items)
// - Account & Privacy (Display Name, Bio/Description, User Settings API, Trade Privacy & Quality)

const AVATAR_CATEGORIES = [
  { id: "wearing", label: "Puesto" },
  { id: "outfits", label: "Atuendos" },
  { id: "41", label: "Cabello" },
  { id: "8", label: "Sombreros" },
  { id: "11", label: "Camisas" },
  { id: "12", label: "Pantalones" },
  { id: "2", label: "Camisetas" },
  { id: "18", label: "Caras" },
  { id: "79", label: "Cabezas" },
  { id: "42", label: "Cara (Acc.)" },
  { id: "46", label: "Espalda" },
  { id: "43", label: "Cuello" },
  { id: "44", label: "Hombros" },
  { id: "47", label: "Cintura" },
  { id: "3d", label: "Ropa 3D", multi: [64, 65, 66, 67, 68, 69, 70, 71, 72] },
];

const SCALE_LABELS = [
  ["height", "Altura", 0.9, 1.05, 0.01],
  ["width", "Anchura", 0.7, 1.0, 0.01],
  ["head", "Cabeza", 0.95, 1.0, 0.01],
  ["proportion", "Proporción", 0.0, 1.0, 0.01],
  ["bodyType", "Complexión", 0.0, 1.0, 0.01],
];

const BODY_ZONES = [
  ["all", "Todo el cuerpo"],
  ["head", "Cabeza"],
  ["torso", "Torso"],
  ["arms", "Brazos"],
  ["legs", "Piernas"],
];

const PRIVACY_META = {
  whoCanJoinMeInExperiences: ["Quién puede unirse a mis partidas", "Controla qué jugadores pueden seguirte a un servidor."],
  whoCanSeeMyInventory: ["Quién puede ver mi inventario", "Define quién puede ver tu ropa, accesorios y coleccionables."],
  whoCanChatWithMeInApp: ["Chat en la aplicación", "Quién puede chatear contigo desde la lista de amigos."],
  whoCanChatWithMeInExperiences: ["Chat dentro de experiencias", "Quién puede enviarte mensajes en el chat del juego."],
  whoCanSendMeMessages: ["Mensajes privados", "Quién puede enviarte mensajes directos en Roblox."],
  whoCanMessageMe: ["Mensajes privados", "Quién puede enviarte mensajes directos en Roblox."],
  whoCanSeeMyOnlineStatus: ["Estado en línea", "Quién puede ver cuándo estás conectado o jugando."],
  whoCanSeeMySocialGraph: ["Lista de amigos y seguidores", "Quién puede ver tus conexiones sociales."],
  whoCanInviteMeToVipServers: ["Invitaciones a servidores privados", "Quién puede invitarte a servidores VIP."],
  whoCanFollowMeInExperiences: ["Seguir a experiencias", "Quién puede unirse a tu instancia desde tu perfil."],
  whoCanWhisperInExperiences: ["Susurros en experiencias", "Quién puede enviarte mensajes privados dentro del juego."],
  themeType: ["Tema oficial de Roblox.com", "Tema visual guardado en tu cuenta web de Roblox."],
  contentRestrictionLevel: ["Madurez de contenido", "Nivel máximo de experiencias permitidas en tu cuenta."],
  allowMarketingEmails: ["Correos promocionales", "Recibir novedades y promociones de Roblox."],
  enableVoiceChat: ["Chat de voz", "Activar o desactivar micrófono en experiencias compatibles."],
};

const OPTION_VALUE_LABELS = {
  All: "Todos",
  AllUsers: "Todos",
  Everyone: "Todos",
  AllAuthenticatedUsers: "Usuarios con cuenta",
  FriendsFollowingAndFollowers: "Amigos, seguidos y seguidores",
  FriendsAndFollowing: "Amigos y seguidos",
  FriendsAndUsersFollowing: "Amigos y seguidos",
  Friends: "Solo amigos",
  Followers: "Seguidores",
  Following: "Seguidos",
  TopFriends: "Mejores amigos",
  NoOne: "Nadie",
  Disabled: "Desactivado",
  Off: "Desactivado",
  On: "Activado",
  Enabled: "Activado",
  True: "Activado",
  False: "Desactivado",
  None: "Ninguno",
  Low: "Bajo",
  Medium: "Medio",
  High: "Alto",
  Dark: "Oscuro",
  Light: "Claro",
};

const TRADE_PRIVACY_OPTIONS = [
  ["All", "Todos"],
  ["Followers", "Seguidores"],
  ["Following", "Seguidos"],
  ["Friends", "Solo amigos"],
  ["NoOne", "Nadie"],
];

const TRADE_VALUE_OPTIONS = [
  ["None", "Sin filtro"],
  ["Low", "Bajo"],
  ["Medium", "Medio"],
  ["High", "Alto"],
];

const FALLBACK_SKIN_COLORS = [
  "#5A4C42", "#7C5C46", "#AF9483", "#CC8E69", "#EAB892", "#F5CD30",
  "#D7C59A", "#C7AC78", "#694028", "#957977", "#A34B4B", "#0D69AC",
  "#6E99CA", "#4B974B", "#A3A2A5", "#1B2A35", "#F8F8F8", "#9B59B6",
];

function normHex(color) {
  if (typeof color !== "string") return "#d7c59a";
  const clean = color.trim().replace(/^#/, "");
  return /^[0-9a-fA-F]{6}$/.test(clean) ? `#${clean.toUpperCase()}` : "#d7c59a";
}

function humanizeKey(key) {
  return key
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/^./, (c) => c.toUpperCase());
}

function formatOptionLabel(val) {
  const s = String(val);
  return OPTION_VALUE_LABELS[s] || humanizeKey(s);
}

function robloxErrorText(result, fallback) {
  const err = result?.json?.errors?.[0];
  if (err?.message) return err.message;
  if (result?.status === 403) return "Permiso denegado (puede requerir desbloquear el PIN de cuenta o verificación 2FA).";
  if (result?.status === 429) return "Demasiadas peticiones; espera un momento e inténtalo de nuevo.";
  return fallback;
}

export function initUserSettings({
  avatarPanel,
  accountPanel,
  getUser,
  robloxJson,
  robloxMutation,
  svgIcon,
  iconMarkup,
  askLogin,
  onAvatarUpdated,
}) {
  let avatarLoadedFor = null;
  let accountLoadedFor = null;
  let avatarRules = null;
  let avatarState = null;
  let activeCategory = "wearing";
  let activeZone = "all";
  const inventoryCache = new Map();
  let outfitsCache = null;

  const setBanner = (el, message, tone = "info") => {
    if (!el) return;
    el.textContent = message || "";
    el.hidden = !message;
    el.dataset.tone = tone;
  };

  const renderSignedOutCard = (panel, title, description) => {
    panel.replaceChildren();
    const card = document.createElement("section");
    card.className = "glass-card empty-auth-card";
    const heading = document.createElement("h2");
    heading.className = "settings-group-title";
    heading.append(svgIcon("lock"), document.createTextNode(title));
    const desc = document.createElement("p");
    desc.className = "setting-desc";
    desc.textContent = description;
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "account-btn primary";
    btn.append(svgIcon("login"), document.createTextNode("Iniciar sesión en Roblox"));
    btn.addEventListener("click", () => askLogin());
    card.append(heading, desc, btn);
    panel.append(card);
  };

  // ---- Avatar Editor ----

  const ensureRules = async () => {
    if (avatarRules) return avatarRules;
    avatarRules = await robloxJson("https://avatar.roblox.com/v1/avatar-rules").catch(() => null);
    return avatarRules;
  };

  const loadFullAvatarThumb = async (userId, imgEl, attempt = 0) => {
    if (!imgEl || !userId) return;
    try {
      const res = await robloxJson(
        `https://thumbnails.roblox.com/v1/users/avatar?userIds=${userId}&size=352x352&format=Png&isCircular=false&t=${Date.now()}`,
      );
      const entry = res?.data?.[0];
      if (entry?.imageUrl && entry.state !== "Pending") {
        imgEl.src = entry.imageUrl;
      } else if (attempt < 5) {
        setTimeout(() => void loadFullAvatarThumb(userId, imgEl, attempt + 1), 900);
      } else if (entry?.imageUrl) {
        imgEl.src = entry.imageUrl;
      }
    } catch {}
  };

  const batchAssetThumbnails = async (ids) => {
    const out = new Map();
    const unique = [...new Set(ids.filter(Boolean))];
    for (let i = 0; i < unique.length; i += 50) {
      const chunk = unique.slice(i, i + 50);
      const res = await robloxJson(
        `https://thumbnails.roblox.com/v1/assets?assetIds=${chunk.join(",")}&size=150x150&format=Png&isCircular=false`,
      ).catch(() => null);
      for (const item of res?.data ?? []) {
        if (item.imageUrl) out.set(item.targetId, item.imageUrl);
      }
    }
    return out;
  };

  const batchOutfitThumbnails = async (ids) => {
    const out = new Map();
    const unique = [...new Set(ids.filter(Boolean))];
    for (let i = 0; i < unique.length; i += 50) {
      const chunk = unique.slice(i, i + 50);
      const res = await robloxJson(
        `https://thumbnails.roblox.com/v1/users/outfits?userOutfitIds=${chunk.join(",")}&size=150x150&format=Png&isCircular=false`,
      ).catch(() => null);
      for (const item of res?.data ?? []) {
        if (item.imageUrl) out.set(item.targetId, item.imageUrl);
      }
    }
    return out;
  };

  const normalizeAvatarModel = (data) => {
    const model = data?.avatarModel || data || {};
    const rawColors = model.bodyColors || {};
    const bodyColors = {
      headColor: normHex(rawColors.headColor || rawColors.headColor3),
      torsoColor: normHex(rawColors.torsoColor || rawColors.torsoColor3),
      rightArmColor: normHex(rawColors.rightArmColor || rawColors.rightArmColor3),
      leftArmColor: normHex(rawColors.leftArmColor || rawColors.leftArmColor3),
      rightLegColor: normHex(rawColors.rightLegColor || rawColors.rightLegColor3),
      leftLegColor: normHex(rawColors.leftLegColor || rawColors.leftLegColor3),
    };
    const rawRig = model.playerAvatarType;
    const playerAvatarType = rawRig === 1 || rawRig === "R6" ? "R6" : "R15";
    const s = model.scales || {};
    const scales = {
      height: Number(s.height ?? 1),
      width: Number(s.width ?? 1),
      head: Number(s.head ?? 1),
      depth: Number(s.depth ?? 1),
      proportion: Number(s.proportion ?? 0),
      bodyType: Number(s.bodyType ?? 0),
    };
    const assets = Array.isArray(model.assets) ? model.assets : [];
    return { bodyColors, playerAvatarType, scales, assets };
  };

  const patchAvatarV4 = async (updateTypes, updateAvatarModel, legacyFallback) => {
    let res = await robloxMutation("PATCH", "https://avatar.roblox.com/v4/avatar", {
      updateTypes,
      avatarDefinition: { updateAvatarModel },
    });
    if (res.status >= 200 && res.status < 300) return res;
    if (typeof legacyFallback === "function") {
      const fb = await legacyFallback();
      if (fb && fb.status >= 200 && fb.status < 300) return fb;
      return fb || res;
    }
    return res;
  };

  const maxNumberForType = (typeId) => {
    const rule = avatarRules?.wearableAssetTypes?.find((t) => t.id === typeId);
    return rule?.maxNumber ?? 1;
  };

  const loadAvatarPanel = async (force = false) => {
    const user = getUser();
    if (!user?.id) {
      avatarLoadedFor = null;
      renderSignedOutCard(
        avatarPanel,
        "Personaliza tu Avatar",
        "Inicia sesión con tu cuenta de Roblox para editar tu ropa, accesorios, atuendos, tono de piel, proporciones y modo R6/R15.",
      );
      return;
    }
    if (!force && avatarLoadedFor === user.id && avatarState) return;

    avatarPanel.innerHTML = `<section class="glass-card"><p class="friends-status">Cargando editor de avatar…</p></section>`;
    const [rules, rawAvatar] = await Promise.all([
      ensureRules(),
      robloxJson("https://avatar.roblox.com/v4/avatar").catch(() => null)
        .then((d) => d || robloxJson("https://avatar.roblox.com/v2/avatar/avatar").catch(() => null)),
    ]);

    if (!rawAvatar) {
      avatarPanel.innerHTML = `<section class="glass-card"><p class="friends-status">No se pudo cargar tu avatar desde Roblox. Comprueba tu conexión e inténtalo de nuevo.</p></section>`;
      return;
    }

    avatarLoadedFor = user.id;
    avatarState = normalizeAvatarModel(rawAvatar);

    avatarPanel.innerHTML = `
      <div class="avatar-layout">
        <div class="avatar-sidebar">
          <section class="glass-card avatar-preview-card">
            <div class="section-head">
              <h2>${iconMarkup("avatar")}Tu Avatar</h2>
              <button type="button" class="ghost-btn avatar-redraw">${iconMarkup("refresh")}Redibujar</button>
            </div>
            <div class="avatar-stage">
              <img class="avatar-full-img" alt="Vista previa del avatar">
            </div>
            <div class="avatar-rig-row">
              <span class="setting-title">Tipo de cuerpo</span>
              <fieldset class="renderer-switch avatar-rig-switch">
                <label><input type="radio" name="avatarRig" value="R6"> R6</label>
                <label><input type="radio" name="avatarRig" value="R15"> R15</label>
              </fieldset>
            </div>
            <p class="user-feedback avatar-feedback" hidden></p>
          </section>

          <section class="glass-card avatar-colors-card">
            <h2 class="settings-group-title">${iconMarkup("palette")}Tono de piel</h2>
            <div class="skin-zone-tabs"></div>
            <div class="skin-swatches"></div>
            <label class="skin-custom-row">
              <span>Color personalizado</span>
              <input type="color" class="skin-custom-input" value="${avatarState.bodyColors.headColor}">
            </label>
          </section>

          <section class="glass-card avatar-scales-card">
            <div class="section-head">
              <h2>${iconMarkup("sliders")}Proporciones</h2>
              <button type="button" class="account-btn primary avatar-save-scales">${iconMarkup("check")}Aplicar</button>
            </div>
            <div class="scale-sliders"></div>
          </section>
        </div>

        <section class="glass-card avatar-wardrobe-card">
          <div class="section-head">
            <h2>${iconMarkup("sparkles")}Armario y Atuendos</h2>
            <button type="button" class="ghost-btn avatar-save-outfit">${iconMarkup("sparkles")}Guardar atuendo</button>
          </div>
          <div class="wardrobe-tabs" role="tablist"></div>
          <p class="friends-status wardrobe-status" hidden></p>
          <ul class="wardrobe-grid"></ul>
        </section>
      </div>
    `;

    const previewImg = avatarPanel.querySelector(".avatar-full-img");
    const feedbackEl = avatarPanel.querySelector(".avatar-feedback");
    const wardrobeStatus = avatarPanel.querySelector(".wardrobe-status");
    const wardrobeGrid = avatarPanel.querySelector(".wardrobe-grid");
    const tabsEl = avatarPanel.querySelector(".wardrobe-tabs");
    const zoneTabsEl = avatarPanel.querySelector(".skin-zone-tabs");
    const swatchesEl = avatarPanel.querySelector(".skin-swatches");
    const customColorInput = avatarPanel.querySelector(".skin-custom-input");
    const scaleSlidersEl = avatarPanel.querySelector(".scale-sliders");

    void loadFullAvatarThumb(user.id, previewImg);

    const refreshPreview = () => {
      setTimeout(() => void loadFullAvatarThumb(user.id, previewImg), 550);
      onAvatarUpdated?.();
    };

    avatarPanel.querySelector(".avatar-redraw").addEventListener("click", async () => {
      setBanner(feedbackEl, "Solicitando nuevo render del avatar…", "info");
      await robloxMutation("POST", "https://avatar.roblox.com/v1/avatar/redraw-thumbnail").catch(() => null);
      refreshPreview();
      setBanner(feedbackEl, "Vista previa actualizada.", "ok");
    });

    // R6 / R15 rig switch
    const syncRigRadios = (rig) => {
      for (const r of avatarPanel.querySelectorAll('input[name="avatarRig"]')) {
        r.checked = r.value === rig;
        r.closest("label")?.classList.toggle("is-checked", r.checked);
      }
    };
    syncRigRadios(avatarState.playerAvatarType);
    for (const r of avatarPanel.querySelectorAll('input[name="avatarRig"]')) {
      r.addEventListener("change", async () => {
        const nextRig = r.value;
        syncRigRadios(nextRig);
        setBanner(feedbackEl, `Cambiando a ${nextRig}…`, "info");
        const res = await patchAvatarV4(
          ["UpdateAvatarType"],
          { playerAvatarType: nextRig === "R6" ? 1 : 3 },
          () => robloxMutation("POST", "https://avatar.roblox.com/v1/avatar/set-player-avatar-type", { playerAvatarType: nextRig }),
        );
        if (res.status >= 200 && res.status < 300) {
          avatarState.playerAvatarType = nextRig;
          setBanner(feedbackEl, `Modo ${nextRig} guardado.`, "ok");
          refreshPreview();
        } else {
          syncRigRadios(avatarState.playerAvatarType);
          setBanner(feedbackEl, robloxErrorText(res, "No se pudo cambiar el tipo de avatar."), "bad");
        }
      });
    }

    // Skin Tone zone tabs & palette
    for (const [id, label] of BODY_ZONES) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `ghost-btn zone-btn${id === activeZone ? " is-active" : ""}`;
      btn.textContent = label;
      btn.addEventListener("click", () => {
        activeZone = id;
        for (const b of zoneTabsEl.querySelectorAll(".zone-btn")) b.classList.toggle("is-active", b === btn);
        const keyMap = { all: "headColor", head: "headColor", torso: "torsoColor", arms: "rightArmColor", legs: "rightLegColor" };
        customColorInput.value = avatarState.bodyColors[keyMap[activeZone] || "headColor"];
      });
      zoneTabsEl.append(btn);
    }

    const applySkinHex = async (hex) => {
      const cleanHex = normHex(hex);
      const next = { ...avatarState.bodyColors };
      if (activeZone === "all") {
        next.headColor = next.torsoColor = next.rightArmColor = next.leftArmColor = next.rightLegColor = next.leftLegColor = cleanHex;
      } else if (activeZone === "head") {
        next.headColor = cleanHex;
      } else if (activeZone === "torso") {
        next.torsoColor = cleanHex;
      } else if (activeZone === "arms") {
        next.rightArmColor = next.leftArmColor = cleanHex;
      } else if (activeZone === "legs") {
        next.rightLegColor = next.leftLegColor = cleanHex;
      }
      setBanner(feedbackEl, "Aplicando tono de piel…", "info");
      const v2Payload = {
        headColor3: next.headColor.replace(/^#/, ""),
        torsoColor3: next.torsoColor.replace(/^#/, ""),
        rightArmColor3: next.rightArmColor.replace(/^#/, ""),
        leftArmColor3: next.leftArmColor.replace(/^#/, ""),
        rightLegColor3: next.rightLegColor.replace(/^#/, ""),
        leftLegColor3: next.leftLegColor.replace(/^#/, ""),
      };
      const res = await patchAvatarV4(
        ["UpdateBodyColors"],
        { bodyColors: next },
        () => robloxMutation("POST", "https://avatar.roblox.com/v2/avatar/set-body-colors", v2Payload),
      );
      if (res.status >= 200 && res.status < 300) {
        avatarState.bodyColors = next;
        customColorInput.value = cleanHex;
        setBanner(feedbackEl, "Tono de piel actualizado.", "ok");
        refreshPreview();
      } else {
        setBanner(feedbackEl, robloxErrorText(res, "No se pudo cambiar el color."), "bad");
      }
    };

    const palette = (rules?.basicBodyColorsPalette?.length ? rules.basicBodyColorsPalette : null) ||
      FALLBACK_SKIN_COLORS.map((hex) => ({ hexColor: hex, name: hex }));
    for (const swatch of palette.slice(0, 30)) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "skin-swatch";
      const hex = normHex(swatch.hexColor || swatch);
      btn.style.background = hex;
      btn.title = swatch.name || hex;
      btn.setAttribute("aria-label", swatch.name || hex);
      btn.addEventListener("click", () => void applySkinHex(hex));
      swatchesEl.append(btn);
    }
    customColorInput.addEventListener("change", () => void applySkinHex(customColorInput.value));

    // Scale sliders
    const ruleScales = rules?.scales || {};
    const scaleInputs = {};
    for (const [key, label, dMin, dMax, dStep] of SCALE_LABELS) {
      const cfg = ruleScales[key] || {};
      const min = Number(cfg.min ?? dMin);
      const max = Number(cfg.max ?? dMax);
      const step = Number(cfg.increment ?? dStep);
      const val = Math.min(max, Math.max(min, Number(avatarState.scales[key] ?? min)));
      const row = document.createElement("label");
      row.className = "scale-row";
      const head = document.createElement("span");
      head.className = "scale-head";
      const titleSpan = document.createElement("span");
      titleSpan.textContent = label;
      const valSpan = document.createElement("span");
      valSpan.className = "scale-val";
      valSpan.textContent = `${Math.round(val * 100)}%`;
      head.append(titleSpan, valSpan);
      const input = document.createElement("input");
      input.type = "range";
      input.min = String(min);
      input.max = String(max);
      input.step = String(step);
      input.value = String(val);
      input.addEventListener("input", () => {
        valSpan.textContent = `${Math.round(Number(input.value) * 100)}%`;
      });
      scaleInputs[key] = { input, valSpan };
      row.append(head, input);
      scaleSlidersEl.append(row);
    }

    avatarPanel.querySelector(".avatar-save-scales").addEventListener("click", async () => {
      const nextScales = { ...avatarState.scales };
      for (const [k, { input }] of Object.entries(scaleInputs)) {
        nextScales[k] = Number(input.value);
      }
      setBanner(feedbackEl, "Guardando proporciones…", "info");
      const res = await patchAvatarV4(
        ["UpdateScales"],
        { scales: nextScales },
        () => robloxMutation("POST", "https://avatar.roblox.com/v1/avatar/set-scales", nextScales),
      );
      if (res.status >= 200 && res.status < 300) {
        avatarState.scales = nextScales;
        setBanner(feedbackEl, "Proporciones guardadas.", "ok");
        refreshPreview();
      } else {
        setBanner(feedbackEl, robloxErrorText(res, "No se pudieron guardar las proporciones."), "bad");
      }
    });

    // Equip/unequip asset helper
    const setWearingAssets = async (nextAssets) => {
      const payloadAssets = nextAssets.map((a) => ({ id: a.id, ...(a.meta ? { meta: a.meta } : {}) }));
      const res = await patchAvatarV4(
        ["UpdateAssets"],
        { assets: payloadAssets },
        () => robloxMutation("POST", "https://avatar.roblox.com/v2/avatar/set-wearing-assets", { assets: payloadAssets }),
      );
      if (res.status >= 200 && res.status < 300) {
        avatarState.assets = nextAssets;
        setBanner(feedbackEl, "Avatar actualizado.", "ok");
        refreshPreview();
        return true;
      }
      setBanner(feedbackEl, robloxErrorText(res, "No se pudo equipar este objeto."), "bad");
      return false;
    };

    const toggleAsset = async (item) => {
      const wornIds = new Set(avatarState.assets.map((a) => a.id));
      let nextAssets;
      if (wornIds.has(item.id)) {
        nextAssets = avatarState.assets.filter((a) => a.id !== item.id);
      } else {
        const typeId = item.assetType?.id ?? item.assetTypeId;
        const limit = maxNumberForType(typeId);
        const sameType = avatarState.assets.filter((a) => (a.assetType?.id ?? a.assetTypeId) === typeId);
        let base = avatarState.assets;
        if (limit === 1) {
          base = base.filter((a) => (a.assetType?.id ?? a.assetTypeId) !== typeId);
        } else if (sameType.length >= limit) {
          const dropId = sameType[0].id;
          base = base.filter((a) => a.id !== dropId);
        }
        nextAssets = [
          ...base,
          { id: item.id, name: item.name, assetType: { id: typeId, name: item.assetType?.name || "" } },
        ];
      }
      const ok = await setWearingAssets(nextAssets);
      if (ok) void renderWardrobeCategory(activeCategory);
    };

    const wearOutfit = async (outfit) => {
      setBanner(feedbackEl, `Aplicando atuendo «${outfit.name}»…`, "info");
      const details = await robloxJson(`https://avatar.roblox.com/v4/outfits/${outfit.id}/details`).catch(() => null);
      const om = details?.outfitModel;
      if (!om) {
        setBanner(feedbackEl, "No se pudieron leer los detalles de ese atuendo.", "bad");
        return;
      }
      const assets = (om.assets || []).map((a) => ({ id: a.id, ...(a.meta ? { meta: a.meta } : {}) }));
      const rawRig = om.playerAvatarType;
      const rigStr = rawRig === 1 || rawRig === "R6" ? "R6" : "R15";
      const colors = {
        headColor: normHex(om.bodyColors?.headColor || om.bodyColors?.headColor3),
        torsoColor: normHex(om.bodyColors?.torsoColor || om.bodyColors?.torsoColor3),
        rightArmColor: normHex(om.bodyColors?.rightArmColor || om.bodyColors?.rightArmColor3),
        leftArmColor: normHex(om.bodyColors?.leftArmColor || om.bodyColors?.leftArmColor3),
        rightLegColor: normHex(om.bodyColors?.rightLegColor || om.bodyColors?.rightLegColor3),
        leftLegColor: normHex(om.bodyColors?.leftLegColor || om.bodyColors?.leftLegColor3),
      };
      const scales = om.scale || om.scales || avatarState.scales;
      const res = await patchAvatarV4(
        ["UpdateAssets", "UpdateBodyColors", "UpdateScales", "UpdateAvatarType"],
        {
          assets,
          bodyColors: colors,
          scales,
          playerAvatarType: rigStr === "R6" ? 1 : 3,
        },
        null,
      );
      if (res.status >= 200 && res.status < 300) {
        avatarState = {
          assets: om.assets || [],
          bodyColors: colors,
          scales,
          playerAvatarType: rigStr,
        };
        syncRigRadios(rigStr);
        for (const [k, pair] of Object.entries(scaleInputs)) {
          const v = Number(scales[k] ?? 1);
          pair.input.value = String(v);
          pair.valSpan.textContent = `${Math.round(v * 100)}%`;
        }
        setBanner(feedbackEl, `Atuendo «${outfit.name}» aplicado.`, "ok");
        refreshPreview();
      } else {
        setBanner(feedbackEl, robloxErrorText(res, "No se pudo aplicar el atuendo."), "bad");
      }
    };

    avatarPanel.querySelector(".avatar-save-outfit").addEventListener("click", async () => {
      const name = window.prompt("Nombre para el nuevo atuendo:", `Webblox ${new Date().toLocaleDateString("es")}`);
      if (!name?.trim()) return;
      setBanner(feedbackEl, "Guardando atuendo…", "info");
      const res = await robloxMutation("POST", "https://avatar.roblox.com/v4/outfits/create", {
        outfitDefinition: {
          updateOutfitModel: {
            name: name.trim().slice(0, 50),
            assets: avatarState.assets.map((a) => ({ id: a.id, ...(a.meta ? { meta: a.meta } : {}) })),
            bodyColors: avatarState.bodyColors,
            scale: avatarState.scales,
            playerAvatarType: avatarState.playerAvatarType === "R6" ? 1 : 3,
          },
        },
      });
      if (res.status >= 200 && res.status < 300) {
        outfitsCache = null;
        setBanner(feedbackEl, `Atuendo «${name.trim()}» guardado.`, "ok");
        if (activeCategory === "outfits") void renderWardrobeCategory("outfits");
      } else {
        setBanner(feedbackEl, robloxErrorText(res, "No se pudo guardar el atuendo."), "bad");
      }
    });

    const renderWardrobeCategory = async (catId) => {
      activeCategory = catId;
      for (const btn of tabsEl.querySelectorAll(".wardrobe-tab")) {
        btn.classList.toggle("is-active", btn.dataset.cat === catId);
      }
      wardrobeGrid.replaceChildren();
      wardrobeStatus.hidden = false;
      wardrobeStatus.textContent = "Cargando artículos…";

      if (catId === "wearing") {
        const worn = avatarState.assets;
        if (!worn.length) {
          wardrobeStatus.textContent = "No llevas ningún objeto equipado ahora mismo.";
          return;
        }
        const thumbs = await batchAssetThumbnails(worn.map((a) => a.id));
        wardrobeStatus.hidden = true;
        for (const item of worn) {
          const li = document.createElement("li");
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = "wardrobe-item is-equipped";
          const imgWrap = document.createElement("div");
          imgWrap.className = "wardrobe-thumb";
          const img = document.createElement("img");
          img.alt = "";
          img.loading = "lazy";
          if (thumbs.get(item.id)) img.src = thumbs.get(item.id);
          const badge = document.createElement("span");
          badge.className = "equipped-tag";
          badge.append(svgIcon("check"));
          imgWrap.append(img, badge);
          const name = document.createElement("span");
          name.className = "wardrobe-name";
          name.textContent = item.name || `#${item.id}`;
          const sub = document.createElement("span");
          sub.className = "wardrobe-sub";
          sub.textContent = item.assetType?.name || "Quitar";
          btn.append(imgWrap, name, sub);
          btn.addEventListener("click", () => void toggleAsset(item));
          li.append(btn);
          wardrobeGrid.append(li);
        }
        return;
      }

      if (catId === "outfits") {
        if (!outfitsCache) {
          const data = await robloxJson(`https://avatar.roblox.com/v2/avatar/users/${user.id}/outfits?itemsPerPage=50&outfitType=Avatar`).catch(() => null);
          outfitsCache = Array.isArray(data?.data) ? data.data : [];
        }
        if (!outfitsCache.length) {
          wardrobeStatus.textContent = "No tienes atuendos guardados.";
          return;
        }
        const thumbs = await batchOutfitThumbnails(outfitsCache.map((o) => o.id));
        wardrobeStatus.hidden = true;
        for (const outfit of outfitsCache) {
          const li = document.createElement("li");
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = "wardrobe-item";
          const imgWrap = document.createElement("div");
          imgWrap.className = "wardrobe-thumb";
          const img = document.createElement("img");
          img.alt = "";
          img.loading = "lazy";
          if (thumbs.get(outfit.id)) img.src = thumbs.get(outfit.id);
          imgWrap.append(img);
          const name = document.createElement("span");
          name.className = "wardrobe-name";
          name.textContent = outfit.name;
          const sub = document.createElement("span");
          sub.className = "wardrobe-sub";
          sub.textContent = "Aplicar atuendo";
          btn.append(imgWrap, name, sub);
          btn.addEventListener("click", () => void wearOutfit(outfit));
          li.append(btn);
          wardrobeGrid.append(li);
        }
        return;
      }

      const cat = AVATAR_CATEGORIES.find((c) => c.id === catId);
      const typeIds = cat?.multi || [Number(catId)];
      let items = inventoryCache.get(catId);
      if (!items) {
        const fetched = await Promise.all(
          typeIds.map((tid) =>
            robloxJson(`https://inventory.roblox.com/v2/users/${user.id}/inventory/${tid}?limit=50&sortOrder=Desc`)
              .then((res) => (res?.data ?? []).map((x) => ({ id: x.assetId, name: x.assetName || x.name, assetTypeId: tid })))
              .catch(() => []),
          ),
        );
        items = fetched.flat();
        inventoryCache.set(catId, items);
      }

      if (!items.length) {
        wardrobeStatus.textContent = "No tienes artículos en esta categoría.";
        return;
      }

      const thumbs = await batchAssetThumbnails(items.map((a) => a.id));
      const wornIds = new Set(avatarState.assets.map((a) => a.id));
      wardrobeStatus.hidden = true;
      for (const item of items) {
        const equipped = wornIds.has(item.id);
        const li = document.createElement("li");
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = `wardrobe-item${equipped ? " is-equipped" : ""}`;
        const imgWrap = document.createElement("div");
        imgWrap.className = "wardrobe-thumb";
        const img = document.createElement("img");
        img.alt = "";
        img.loading = "lazy";
        if (thumbs.get(item.id)) img.src = thumbs.get(item.id);
        imgWrap.append(img);
        if (equipped) {
          const badge = document.createElement("span");
          badge.className = "equipped-tag";
          badge.append(svgIcon("check"));
          imgWrap.append(badge);
        }
        const name = document.createElement("span");
        name.className = "wardrobe-name";
        name.textContent = item.name || `#${item.id}`;
        const sub = document.createElement("span");
        sub.className = "wardrobe-sub";
        sub.textContent = equipped ? "Equipado (quitar)" : "Equipar";
        btn.append(imgWrap, name, sub);
        btn.addEventListener("click", () => void toggleAsset(item));
        li.append(btn);
        wardrobeGrid.append(li);
      }
    };

    for (const cat of AVATAR_CATEGORIES) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `ghost-btn wardrobe-tab${cat.id === activeCategory ? " is-active" : ""}`;
      btn.dataset.cat = cat.id;
      btn.textContent = cat.label;
      btn.addEventListener("click", () => void renderWardrobeCategory(cat.id));
      tabsEl.append(btn);
    }

    void renderWardrobeCategory(activeCategory);
  };

  // ---- Account & Privacy Panel ----

  const loadAccountPanel = async (force = false) => {
    const user = getUser();
    if (!user?.id) {
      accountLoadedFor = null;
      renderSignedOutCard(
        accountPanel,
        "Cuenta y Privacidad de Roblox",
        "Inicia sesión para editar tu nombre visible, biografía, privacidad de inventario, chat, uniones a partidas e intercambios.",
      );
      return;
    }
    if (!force && accountLoadedFor === user.id) return;

    accountPanel.innerHTML = `<section class="glass-card"><p class="friends-status">Cargando configuración de tu cuenta de Roblox…</p></section>`;

    const [descRes, settingsRes, tradePrivacyRes, tradeValueRes] = await Promise.all([
      robloxJson("https://users.roblox.com/v1/description").catch(() => null),
      robloxJson("https://apis.roblox.com/user-settings-api/v1/user-settings/settings-and-options").catch(() => null),
      robloxJson("https://accountsettings.roblox.com/v1/trade-privacy").catch(() => null),
      robloxJson("https://accountsettings.roblox.com/v1/trade-value").catch(() => null),
    ]);

    accountLoadedFor = user.id;
    accountPanel.innerHTML = `
      <section class="glass-card settings-group">
        <div class="section-head">
          <h2>${iconMarkup("edit")}Perfil de Roblox (@${user.name})</h2>
          <button type="button" class="ghost-btn account-reload">${iconMarkup("refresh")}Recargar</button>
        </div>
        <p class="user-feedback profile-feedback" hidden></p>
        <div class="setting-row">
          <div class="setting-meta">
            <span class="setting-title">Nombre visible (Display Name)</span>
            <span class="setting-desc">Nombre que ven los demás jugadores. Roblox solo permite cambiarlo cada 7 días.</span>
          </div>
          <form class="inline-edit-form display-name-form">
            <input type="text" maxlength="20" minlength="3" class="inline-text-input display-name-input" required>
            <button type="submit" class="account-btn primary">${iconMarkup("check")}Guardar</button>
          </form>
        </div>
        <div class="setting-row setting-row-col">
          <div class="setting-meta">
            <span class="setting-title">Biografía / Descripción (About)</span>
            <span class="setting-desc">Texto público de tu perfil de Roblox (máximo 1000 caracteres).</span>
          </div>
          <form class="bio-edit-form">
            <textarea rows="3" maxlength="1000" class="inline-text-input bio-input" placeholder="Escribe algo sobre ti…"></textarea>
            <div class="bio-actions">
              <button type="submit" class="account-btn primary">${iconMarkup("check")}Guardar descripción</button>
            </div>
          </form>
        </div>
      </section>

      <section class="glass-card settings-group">
        <h2 class="settings-group-title">${iconMarkup("shield")}Privacidad y Social</h2>
        <p class="user-feedback privacy-feedback" hidden></p>
        <div class="privacy-rows"></div>
      </section>

      <section class="glass-card settings-group">
        <h2 class="settings-group-title">${iconMarkup("lock")}Intercambios (Trades)</h2>
        <p class="user-feedback trade-feedback" hidden></p>
        <div class="trade-rows"></div>
      </section>
    `;

    accountPanel.querySelector(".account-reload").addEventListener("click", () => void loadAccountPanel(true));

    const profileFeedback = accountPanel.querySelector(".profile-feedback");
    const displayInput = accountPanel.querySelector(".display-name-input");
    displayInput.value = user.displayName || user.name || "";

    accountPanel.querySelector(".display-name-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      const next = displayInput.value.trim();
      if (!next) return;
      setBanner(profileFeedback, "Actualizando nombre visible…", "info");
      const res = await robloxMutation("PATCH", `https://users.roblox.com/v1/users/${user.id}/display-names`, {
        newDisplayName: next,
      });
      if (res.status >= 200 && res.status < 300) {
        setBanner(profileFeedback, `Nombre visible actualizado a «${next}».`, "ok");
        onAvatarUpdated?.();
      } else {
        setBanner(profileFeedback, robloxErrorText(res, "No se pudo cambiar el nombre visible."), "bad");
      }
    });

    const bioInput = accountPanel.querySelector(".bio-input");
    bioInput.value = descRes?.description ?? "";
    accountPanel.querySelector(".bio-edit-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      setBanner(profileFeedback, "Guardando descripción…", "info");
      const res = await robloxMutation("POST", "https://users.roblox.com/v1/description", {
        description: bioInput.value,
      });
      if (res.status >= 200 && res.status < 300) {
        setBanner(profileFeedback, "Descripción del perfil guardada.", "ok");
      } else {
        setBanner(profileFeedback, robloxErrorText(res, "No se pudo actualizar la descripción."), "bad");
      }
    });

    // Privacy settings from user-settings-api
    const privacyFeedback = accountPanel.querySelector(".privacy-feedback");
    const privacyRows = accountPanel.querySelector(".privacy-rows");
    const entries = settingsRes && typeof settingsRes === "object" ? Object.entries(settingsRes) : [];

    let renderedCount = 0;
    for (const [key, item] of entries) {
      if (!item || typeof item !== "object" || !Array.isArray(item.options) || !item.options.length) continue;
      renderedCount++;
      const row = document.createElement("div");
      row.className = "setting-row";

      const meta = document.createElement("div");
      meta.className = "setting-meta";
      const title = document.createElement("span");
      title.className = "setting-title";
      title.textContent = PRIVACY_META[key]?.[0] || humanizeKey(key);
      const desc = document.createElement("span");
      desc.className = "setting-desc";
      desc.textContent = PRIVACY_META[key]?.[1] || `Ajuste de cuenta (${key}).`;
      meta.append(title, desc);

      const select = document.createElement("select");
      select.className = "privacy-select";
      let previousVal = String(item.currentValue ?? "");
      for (const opt of item.options) {
        const val = opt?.option?.settingValue ?? opt?.settingValue ?? opt?.value ?? opt;
        if (val === undefined || val === null) continue;
        const optEl = document.createElement("option");
        optEl.value = String(val);
        optEl.textContent = formatOptionLabel(val);
        if (opt?.isEnabled === false) optEl.disabled = true;
        if (String(val) === previousVal) optEl.selected = true;
        select.append(optEl);
      }

      select.addEventListener("change", async () => {
        const nextVal = select.value;
        select.disabled = true;
        setBanner(privacyFeedback, `Guardando «${title.textContent}»…`, "info");
        const res = await robloxMutation("POST", "https://apis.roblox.com/user-settings-api/v1/user-settings", {
          [key]: nextVal,
        });
        select.disabled = false;
        if (res.status >= 200 && res.status < 300) {
          previousVal = nextVal;
          setBanner(privacyFeedback, `Guardado: ${title.textContent} → ${formatOptionLabel(nextVal)}.`, "ok");
        } else {
          select.value = previousVal;
          setBanner(privacyFeedback, robloxErrorText(res, `No se pudo cambiar ${title.textContent}.`), "bad");
        }
      });

      row.append(meta, select);
      privacyRows.append(row);
    }

    if (!renderedCount) {
      const empty = document.createElement("p");
      empty.className = "friends-status";
      empty.textContent = "Roblox no devolvió ajustes de privacidad editables (puede estar bloqueado por control parental o restricción de cuenta).";
      privacyRows.append(empty);
    }

    // Trade Privacy & Trade Value
    const tradeFeedback = accountPanel.querySelector(".trade-feedback");
    const tradeRows = accountPanel.querySelector(".trade-rows");
    const buildTradeSelect = (label, descText, currentVal, options, endpoint, field) => {
      const row = document.createElement("div");
      row.className = "setting-row";
      const meta = document.createElement("div");
      meta.className = "setting-meta";
      const title = document.createElement("span");
      title.className = "setting-title";
      title.textContent = label;
      const desc = document.createElement("span");
      desc.className = "setting-desc";
      desc.textContent = descText;
      meta.append(title, desc);

      const select = document.createElement("select");
      select.className = "privacy-select";
      let prev = String(currentVal || options[0][0]);
      for (const [val, txt] of options) {
        const o = document.createElement("option");
        o.value = val;
        o.textContent = txt;
        if (val === prev) o.selected = true;
        select.append(o);
      }
      select.addEventListener("change", async () => {
        const next = select.value;
        select.disabled = true;
        setBanner(tradeFeedback, `Guardando «${label}»…`, "info");
        const res = await robloxMutation("POST", endpoint, { [field]: next });
        select.disabled = false;
        if (res.status >= 200 && res.status < 300) {
          prev = next;
          setBanner(tradeFeedback, `${label} actualizado.`, "ok");
        } else {
          select.value = prev;
          setBanner(tradeFeedback, robloxErrorText(res, `No se pudo actualizar ${label}.`), "bad");
        }
      });
      row.append(meta, select);
      tradeRows.append(row);
    };

    buildTradeSelect(
      "Quién puede comerciar conmigo",
      "Controla quién puede enviarte ofertas de intercambio de objetos.",
      tradePrivacyRes?.tradePrivacy,
      TRADE_PRIVACY_OPTIONS,
      "https://accountsettings.roblox.com/v1/trade-privacy",
      "tradePrivacy",
    );
    buildTradeSelect(
      "Filtro de calidad de intercambio",
      "Bloquea ofertas con objetos de menor valor que los tuyos.",
      tradeValueRes?.tradeValue,
      TRADE_VALUE_OPTIONS,
      "https://accountsettings.roblox.com/v1/trade-value",
      "tradeValue",
    );
  };

  return {
    refreshActive(activeTab) {
      if (activeTab === "avatar") void loadAvatarPanel();
      else if (activeTab === "account") void loadAccountPanel();
    },
    resetSession() {
      avatarLoadedFor = null;
      accountLoadedFor = null;
      avatarState = null;
      outfitsCache = null;
      inventoryCache.clear();
    },
  };
}
