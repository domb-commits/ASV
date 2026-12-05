// ==UserScript==
// @name         Asistente de Validación
// @namespace    https://github.com/domb-commits/ASV
// @version      1.6.12
// @description  Automatización y asistencia para validación de recetas
// @author       You
// @match        http://10.7.33.28/hlcm6/receta500.php
// @updateURL    https://raw.githubusercontent.com/domb-commits/ASV/main/asistente.js
// @downloadURL  https://raw.githubusercontent.com/domb-commits/ASV/main/asistente.js
// @grant        none
// @run-at       document-end
// ==/UserScript==

(function(){
	'use strict';
	
    if(document.getElementById("custom-floating-menu")) return;

    // Cache the initial jQuery instance for DataTables
    const _baseJQuery = window.$ || window.jQuery;

    // =========================================================================
    // MASTER CONFIGURATION: EDIT THIS LIST ON GITHUB TO UPDATE ALL PCs AT ONCE
    // =========================================================================
    const MASTER_PA = [
        { o: "777-0252", d: "112-0030" },
        { o: "102-0026", d: "102-0027" },
    //  { o: "777-0061", d: "107-0003" },
        { o: "101-0164", d: "101-0154" },
        { o: "118-0010", d: "777-0079" },
        { o: "111-0089", d: "111-0016" },
        { o: "118-0011", d: "777-0123" },
    //	{ o: "777-0232", d: "777-0220" },
        { o: "101-0180", d: "101-0181" },
        { o: "101-0187", d: "101-0126" },
        { o: "101-0185", d: "101-0039" },
        { o: "117-0079", d: "117-0007" },
      //{ o: "102-0005", d: "102-0034" },
        { o: "202-0627", d: "202-0001" },
        { o: "105-0132", d: "105-0005" },
        { o: "101-0023", d: "101-0173" },
     // { o: "114-0065", d: "114-0016" },
    //  { o: "103-0022", d: "103-0019" },
		{ o: "105-0010", d: "105-0134" },
        { o: "101-0212", d: "101-0213" },
		{ o: "109-0004", d: "109-0005" },
	//	{ o: "111-0016", d: "111-0017" },
		{ o: "115-0003", d: "112-0009" },
        { o: "105-0094", d: "105-0040" },
        { o: "102-0035", d: "102-0012" },
        { o: "112-0028", d: "112-0035" },
        { o: "108-0059", d: "108-0057" },
        { o: "777-0058", d: "211-0012" },
        { o: "101-0223", d: "101-0188" },
        { o: "107-0051", d: "777-0050" }
    ];

    // =========================================================================
    // SINGLE UNIT MEDICATION CODES
    // =========================================================================
    const SINGLE_UNIT_MEDS = [
				"101-0031","101-0191","101-0197","102-0005","102-0029","102-0034","102-0036","103-0013",
				"103-0015","103-0016","103-0017","103-0022","104-0001","105-0002","105-0018","105-0020",
				"105-0034","105-0052","105-0108","105-0115","105-0130","105-0131","105-0133","107-0008",
				"107-0013","109-0021","111-0023","111-0025","111-0026","111-0027","111-0029","111-0038",
				"111-0055","111-0059","111-0074","112-0009","112-0010","112-0019","112-0022","113-0002",
				"113-0050","114-0005","114-0006","114-0012","114-0016","114-0044","114-0065","114-0067",
				"115-0004","115-0008","115-0009","115-0013","115-0019","115-0020","116-0030","116-0109",
				"117-0009","117-0014","117-0064","118-0003","118-0010","118-0011","118-0054","118-0062",
				"119-0050","202-0001","202-0416","209-0086","211-0012","777-0012","777-0020","777-0044",
				"777-0046","777-0050","777-0052","777-0053","777-0057","777-0059","777-0061","777-0062",
				"777-0068","777-0070","777-0072","777-0074","777-0079","777-0109","777-0123","777-0135",
				"777-0154","777-0160","777-0167","777-0234","777-0236","777-0259"
    ];
    // =========================================================================
	const PRESET_SERVICES = [
    "AGUDO INDIFERENCIADO B",
    "HOSPITAL DE DIA QUIRURGICO",
    "CIRUGIA (BLOQUE QUIRURGICO)",
    "LACTANTES",
    "PSIQUIATRIA CORTA ESTADIA",
    "UAI PEDIATRICO",
    "URGENCIA"
	];

    // =========================================================================
    // FRACCIONABLES: meds the IV compound unit can split/prepare (fraccionables_sam.csv)
    // Rows containing one of these codes are highlighted yellow in the validation modal
    // =========================================================================
    const FRACCIONABLES = new Set([
        "105-0053", // CASPOFUNGINA 70 MG FA IV
        "105-0048", // ANFOTERICINA LIPOSOMAL 50 MG FA IV
        "105-0046", // ANIDULAFUNGINA 100 MG FA. 30 ML IV
        "105-0076", // DAPTOMICINA 500 MG FA IV
        "105-0125", // COLISTIN BASE 100 MG FA IV
        "105-0092", // ERTAPENEM 1G FA IV
        "105-0050", // FLUCONAZOL 200 MG / 100ML FA IV
        "105-0061", // LINEZOLID 600 MG / 300 ML FA IV
        "105-0012", // PIPERACILINA + TAZOBACTAM 4.5 G FA IV
        "108-0016", // FILGRASTIM 300 MCG/1 ML JERINGA SC
        "108-0068"  // FILGRASTRIM 300 MCG / 1ML AMP VIA SC (SOLO TPH)
    ]);

    // =========================================================================
    // HOLIDAYS (non-working days besides Sat/Sun), format "YYYY-MM-DD"
    // Add the next year's dates to this list and bump @version to push them to all PCs.
    // =========================================================================
    const HOLIDAYS = [
        // 2026
        "2026-12-08", // Inmaculada Concepción (mar)
        "2026-12-25", // Navidad (vie)
        // 2027
        // "2027-01-01",
    ];

    // How many consecutive days a prescription validated today has to cover:
    // today + every following Saturday / Sunday / holiday (1 = normal day).
    const DAY_NAMES = ["dom", "lun", "mar", "mié", "jue", "vie", "sáb"];
    const toISO = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const isNonWorking = d => d.getDay() === 0 || d.getDay() === 6 || HOLIDAYS.includes(toISO(d));
    const getCoverInfo = (from = new Date()) => {
        const last = new Date(from.getFullYear(), from.getMonth(), from.getDate());
        let days = 1;
        for (;;) {
            const next = new Date(last.getFullYear(), last.getMonth(), last.getDate() + 1);
            if (!isNonWorking(next)) break;
            last.setTime(next.getTime());
            days++;
        }
        return { days, last };   // last = final day covered by today's validation
    };

    const s = document.createElement("style");
    s.innerHTML = ".sam-btn{transition:all 0.2s; border:none !important; cursor:pointer; width:100% !important; display:block; text-align:center; box-sizing:border-box;}.sam-active{transform:translateY(2px);filter:brightness(0.9);}.sam-separator{border-top:1px solid #e9ecef;margin:4px 0;width:100%;}#sam-tooltip{position:fixed;background:#2d3436;color:#fff;padding:8px 12px;border-radius:6px;font-size:11px;z-index:2147483647;pointer-events:none;display:none;max-width:220px;box-shadow:0 4px 12px rgba(0,0,0,0.2);line-height:1.4;font-family:sans-serif;} .sam-input{border:1px solid #ced4da; border-radius:4px; padding:8px; font-size:11px; width:100% !important; box-sizing:border-box; background:#fff !important; color:#333 !important;} .sam-input:focus{outline:2px solid #a2c2e8 !important; border-color:transparent !important;}";
    // Keep in sync with @version above (@grant none → GM_info is unavailable)
    const SCRIPT_VERSION = "1.6.12";

    s.innerHTML += `
    .sam-tree{position:absolute;left:0;bottom:0;width:100%;height:100%;z-index:-1;pointer-events:none;opacity:0.09;}
    .sam-lights{position:absolute;top:0;left:0;width:100%;pointer-events:none;overflow:visible;}
    .sam-bulb{animation:sam-twinkle 1.8s ease-in-out infinite;}
    @keyframes sam-twinkle{0%,100%{opacity:.8;filter:drop-shadow(0 0 0 currentColor);}50%{opacity:1;filter:drop-shadow(0 0 3px currentColor);}}
    .sam-flake{opacity:.9;animation:sam-fall 5s linear infinite;}
    @keyframes sam-fall{0%{transform:translate(0,0);opacity:0;}12%{opacity:.9;}85%{opacity:.9;}100%{transform:translate(var(--dx,4px),var(--h,50px));opacity:0;}}
    .sam-ver{font-size:9px;font-weight:600;color:#2e7d32;background:#fff;border:1px solid #a5d6a7;border-radius:8px;padding:1px 6px;margin-left:6px;letter-spacing:0;text-shadow:none;display:inline-block;line-height:11px;vertical-align:middle;}
    .sam-days-hl{background:#ffe69c !important;outline:2px solid #e0a800;outline-offset:-2px;animation:sam-pulse 1.4s ease-in-out infinite;}
    @keyframes sam-pulse{0%,100%{outline-color:#e0a800;}50%{outline-color:#fff3cd;}}
    tr.sam-fraccionable > td{background-color:#fff3cd !important;}
    .sam-frac-badge{display:inline-block;margin-top:14px;padding:6px 16px;background:#ffe69c;color:#856404;border:1px solid #e0a800;border-radius:12px;font-size:12px;font-weight:700;letter-spacing:0.5px;text-transform:uppercase;line-height:1.2;font-family:'Segoe UI',Tahoma,sans-serif;}
    @media (prefers-reduced-motion: reduce){.sam-bulb{animation:none;opacity:1;}.sam-flake{animation:none;}.sam-days-hl{animation:none;}}
    `;
    document.head.appendChild(s);

    const q = document.createElement("div");
    q.id = "sam-tooltip";
    document.body.appendChild(q);

    const e = document.createElement("div");
    e.id = "custom-floating-menu";
    e.style.cssText = "position:fixed;top:20px;right:20px;background:#fff;border:1px solid #dee2e6;border-radius:12px;box-shadow:0 10px 40px rgba(0,0,0,0.2);z-index:2147483646;display:flex;flex-direction:column;font-family:'Segoe UI',Tahoma,sans-serif;width:260px;min-width:260px;overflow:hidden;user-select:none;transition:width 0.15s ease-out, min-width 0.15s ease-out;";

    const t = document.createElement("div");
    t.style.cssText = "position:relative;background:linear-gradient(180deg,#388e3c,#2e7d32);color:#fff;text-shadow:0 1px 2px rgba(0,0,0,0.35);padding:12px;cursor:move;display:flex;justify-content:space-between;align-items:center;font-size:11px;font-weight:bold;border-bottom:1px solid #1b5e20;";
    t.innerHTML = `<span>ASISTENTE DE VALIDACIÓN<span class="sam-ver">v${SCRIPT_VERSION}</span></span>`;

    // Christmas decor for the title bar, drawn as one SVG overlay:
    //  - a row of bulbs hanging at irregular spacing, cord length and tilt from a wire
    //    along the BOTTOM edge of the bar; the SVG is taller than the bar
    //    (overflow visible) so the bulbs hang down over the menu body
    //  - a snow drift along the top edge and a few falling flakes (kept inside the bar)
    // Rebuilt only when the bar size changes (260px ↔ 340px sub-views); it is called
    // from the 1s polling interval, so no MutationObserver is needed.
    const buildLights = () => {
        const w = t.clientWidth, h = t.clientHeight;
        const key = w + 'x' + h;
        if (!w || !h || t.dataset.samLightsKey === key) return;
        t.dataset.samLightsKey = key;
        const old = t.querySelector('.sam-lights');
        if (old) old.remove();

        const f = v => v.toFixed(1);
        // Wire: a gentle wave hugging the bottom edge, overshooting both sides
        const hang = 26;                                       // room below the bar for the bulbs
        const wireY = x => h - 3 + 1.8 * Math.sin(x / 38);
        let wire = `M-4,${f(wireY(-4))}`;
        for (let x = -1; x <= w + 4; x += 3) wire += ` L${x},${f(wireY(x))}`;

        // Bulbs: uneven gaps, cord lengths, tilts and colour order (deterministic, so a
        // rebuild after a resize looks the same)
        const gaps   = [17, 12, 22, 14, 19, 11, 23, 15, 13, 20];
        const cords  = [3, 1, 4, 2, 4, 1, 3, 2, 4, 1, 3];
        const tilts  = [-12, 8, -5, 15, -9, 6, -14, 10, -4, 12];
        const colors = ['#ff5252', '#ffd54f', '#42a5f5', '#ff9800'];
        const order  = [0, 2, 1, 3, 1, 0, 3, 2, 0, 1, 2, 3, 0, 3];
        let bulbs = '';
        for (let x = 8, b = 0; x < w - 6; x += gaps[b % gaps.length], b++) {
            const y = wireY(x), c = cords[b % cords.length];
            bulbs += `<line x1="${f(x)}" y1="${f(y)}" x2="${f(x)}" y2="${f(y + c)}" stroke="#14381a" stroke-width="1"/>`
                  +  `<g transform="translate(${f(x)},${f(y + c)}) rotate(${tilts[b % tilts.length]})">`
                  +  `<g class="sam-bulb" style="color:${colors[order[b % order.length]]};animation-delay:${((b % 5) * 0.4).toFixed(1)}s">`
                  +  `<path d="M0,1 C-3.6,3.5 -3.6,8 0,12.5 C3.6,8 3.6,3.5 0,1Z" fill="currentColor"/>`
                  +  `<ellipse cx="-1.2" cy="5.5" rx="0.8" ry="2" fill="#fff" opacity=".5"/></g>`
                  +  `<rect x="-2" y="-1" width="4" height="4" rx="1" fill="#263238"/></g>`;
        }

        // Snow drift along the top edge (rounded lobes of varying depth)
        const lobes = Math.max(6, Math.round(w / 16)), lw = w / lobes;
        const depths = [3, 6, 3, 5, 4, 7, 4];
        let cap = `M0,0 L${w},0 L${w},3`;
        for (let k = lobes - 1; k >= 0; k--) {
            const xl = k * lw, xr = (k + 1) * lw;
            cap += ` Q${f((xl + xr) / 2)},${3 + 2 * depths[k % 7]} ${f(xl)},3`;
        }
        cap += ' Z';

        // Falling flakes
        const fc = Math.max(10, Math.round(w / 16));
        let flakes = '';
        for (let k = 0; k < fc; k++) {
            const x = (k + 0.5) * w / fc + 4 * Math.sin(k * 7.3);
            const r = (0.8 + ((k * 5) % 4) * 0.3).toFixed(1);
            const dur = 4.5 + ((k * 3) % 5) * 0.8;
            const delay = (k * 0.9) % dur;
            flakes += `<circle class="sam-flake" cx="${f(x)}" cy="3" r="${r}" fill="#fff" style="--dx:${k % 2 ? 6 : -6}px;animation-duration:${dur.toFixed(1)}s;animation-delay:-${delay.toFixed(1)}s"/>`;
        }

        t.insertAdjacentHTML('afterbegin',
            `<svg class="sam-lights" width="${w}" height="${h + hang}" viewBox="0 0 ${w} ${h + hang}" style="--h:${h}px;height:${h + hang}px" aria-hidden="true">`
          + `<path d="${cap}" fill="#fff" opacity=".96"/>`
          + `<path d="${wire}" fill="none" stroke="#14381a" stroke-width="1.6" stroke-linecap="round"/>`
          + bulbs + flakes + `</svg>`);
    };
    setTimeout(buildLights, 150);

    // Faint pine tree filling the whole menu body, from just under the title bar down to
    // the bottom edge. It sits at z-index:-1 inside the menu's stacking context (above the
    // card background, below every button and panel). It is rebuilt to the menu's current
    // size whenever that changes (each sub-view has a different height); the polling
    // interval calls it, and preserveAspectRatio="none" stretches the old drawing for the
    // moment between a view change and the next rebuild.
    const buildTree = () => {
        const W = e.clientWidth, H = e.clientHeight, top = t.offsetHeight;
        const key = W + 'x' + H + 'x' + top;
        if (!W || !H || !top || e.dataset.samTreeKey === key) return;
        e.dataset.samTreeKey = key;
        const old = e.querySelector('.sam-tree');
        if (old) old.remove();

        const f = v => v.toFixed(1);
        const cx = W / 2;
        const rs = Math.min(14, W * 0.055);                    // star outer radius
        const starCy = top + 6 + rs;
        const trunkH = Math.max(14, (H - top) * 0.07);
        const trunkW = W * 0.11;
        const yTop = starCy + rs + 2, yBase = H - trunkH;
        const B = yBase - yTop;
        const n = B > 330 ? 5 : 4;                             // more tiers on a taller menu
        const hi = B / n * 1.55;                               // tier height (tiers overlap)
        const rOrn = Math.min(7, Math.max(4, W * 0.025));

        let tiers = '', orn = '';
        for (let i = 0; i < n; i++) {
            const apex = yTop + i * (B - hi) / (n - 1), base = apex + hi;
            const hw = (cx - 3) * (0.38 + 0.62 * i / (n - 1)), sc = hi * 0.09;
            // upper tiers are drawn last so they overlap the wider ones below
            tiers = `<path d="M${f(cx)},${f(apex)} L${f(cx + hw)},${f(base)} Q${f(cx + hw / 2)},${f(base + sc)} ${f(cx)},${f(base + sc / 3)} Q${f(cx - hw / 2)},${f(base + sc)} ${f(cx - hw)},${f(base)} Z"/>` + tiers;
            [[0.5, i % 2 ? 0.45 : -0.45], [0.78, i % 2 ? -0.35 : 0.35], [0.28, 0.05]].forEach(([fy, fx], j) => {
                if (j === 2 && i < 2) return;
                orn += `<circle cx="${f(cx + hw * fy * fx)}" cy="${f(apex + hi * fy)}" r="${f(rOrn)}" fill="${(i + j) % 2 ? '#f9a825' : '#c62828'}"/>`;
            });
        }

        let star = '';
        for (let k = 0; k < 10; k++) {
            const ang = (-90 + 36 * k) * Math.PI / 180, r = k % 2 ? rs * 0.43 : rs;
            star += (k ? ' L' : 'M') + f(cx + r * Math.cos(ang)) + ',' + f(starCy + r * Math.sin(ang));
        }

        e.insertAdjacentHTML('afterbegin',
            `<svg class="sam-tree" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true">`
          + `<rect x="${f(cx - trunkW / 2)}" y="${f(yBase - 4)}" width="${f(trunkW)}" height="${f(trunkH + 4)}" fill="#6d4c41"/>`
          + `<g fill="#388e3c" stroke="#1b5e20" stroke-width="2" stroke-linejoin="round">${tiers}</g>`
          + `<path d="${star} Z" fill="#f9a825"/>${orn}</svg>`);
    };
    setTimeout(buildTree, 150);

    t.ondblclick = () => {
        document.querySelectorAll('input[id^="txt_cantidad_qf_"]').forEach(inp => inp.removeAttribute('readonly'));
    };

    const n = document.createElement("span");
    n.innerText = "✕";
    n.style.cssText = "cursor:pointer;padding:0 5px;font-size:14px;";
    n.onclick = () => e.remove();
    t.appendChild(n);
    e.appendChild(t);

    // Small breathing space under the title bar so the hanging bulbs don't cover the labels below
    const lightsGap = document.createElement("div");
    lightsGap.style.cssText = "height:12px;flex:0 0 12px;";
    e.appendChild(lightsGap);

    let r = !1, i, l, a, c;
    t.onmousedown = function(t){r=!0,i=t.clientX-e.offsetLeft,l=t.clientY-e.offsetTop};
    document.onmousemove = function(t){if(r){a=t.clientX-i;c=t.clientY-l;e.style.left=a+"px";e.style.top=c+"px";e.style.bottom="auto";e.style.right="auto"}};
    document.onmouseup = () => r = !1;

    const o = document.createElement("div");
    o.style.cssText = "padding:10px;display:flex;flex-direction:column;gap:8px;width:100%;box-sizing:border-box;";
    e.appendChild(o);

    // ==========================================
    // PATIENT ANALYTICS HEADER
    // ==========================================
    const statsHeader = document.createElement("div");
    statsHeader.style.cssText = "display:flex; justify-content:space-between; font-size:10px; font-weight:bold; padding-bottom:6px; border-bottom:1px solid #e9ecef; margin-bottom:2px;";
    
	const newPatEl = document.createElement("div");
	    newPatEl.style.cssText = "color:#0c5460; cursor:pointer; text-decoration:underline; transition:0.2s;";
	    newPatEl.innerText = "Pacientes nuevos: -";
	    
	    newPatEl.onmouseenter = () => {
	        newPatEl.style.color = "#0056b3";
	        q.innerText = "Identifica pacientes que tengan una receta en la ultima fecha filtrada y no hayan tenido una anteriormente";
	        q.style.display = "block";
	        const rect = newPatEl.getBoundingClientRect();
	        q.style.left = (rect.right + 12) + "px";
	        q.style.top = rect.top + "px";
	    };
	    
	    newPatEl.onmouseleave = () => {
	        newPatEl.style.color = "#0c5460";
	        q.style.display = "none";
	    };
    
    const discPatEl = document.createElement("div");
    discPatEl.style.cssText = "color:#856404; cursor:pointer; text-decoration:underline; transition:0.2s;";
    discPatEl.innerText = "Pacientes de alta: -";
    discPatEl.onmouseenter = () => discPatEl.style.color = "#d39e00";
    discPatEl.onmouseleave = () => discPatEl.style.color = "#856404";
    
    statsHeader.appendChild(newPatEl);
    statsHeader.appendChild(discPatEl);
    o.appendChild(statsHeader);

    // ==========================================
    // MULTI-DAY WARNING (Fridays / day before a holiday)
    // Banner under the stats header + pulsing highlight on the matching "X nD" button.
    // Refreshed from the 1s polling interval (also covers a shift crossing midnight).
    // ==========================================
    const daysBanner = document.createElement("div");
    daysBanner.style.cssText = "display:none;background:#fff3cd;color:#856404;border:1px solid #ffe69c;border-radius:8px;padding:8px;text-align:center;font-size:10px;font-weight:bold;line-height:1.4;";
    o.appendChild(daysBanner);

    const updateDaysWarning = () => {
        const { days, last } = getCoverInfo();
        const key = days + '|' + toISO(last);
        if (daysBanner.dataset.samKey !== key) {
            daysBanner.dataset.samKey = key;
            if (days > 1) {
                const dd = String(last.getDate()).padStart(2, '0'), mm = String(last.getMonth() + 1).padStart(2, '0');
                daysBanner.innerHTML = `⚠️ HOY VALIDAR POR ${days} DÍAS<div style="font-weight:600;font-size:9px;margin-top:2px;">Cubre hasta ${DAY_NAMES[last.getDay()]} ${dd}/${mm}${days > 4 ? " · X 4D es el máximo" : ""}</div>`;
                daysBanner.style.display = "block";
            } else {
                daysBanner.style.display = "none";
            }
        }
        const target = days > 1 ? `X ${Math.min(days, 4)}D` : null;
        document.querySelectorAll('.sam-btn').forEach(b => b.classList.toggle('sam-days-hl', !!target && b.textContent.trim() === target));
    };
    setTimeout(updateDaysWarning, 200);

    const p = document.createElement("div");
    p.style.cssText = "padding:10px;display:none;flex-direction:column;gap:8px;width:100%;box-sizing:border-box;";

    const s_view = document.createElement("div");
    s_view.style.cssText = "padding:10px;display:none;flex-direction:column;gap:8px;width:100%;box-sizing:border-box;";

    const prevent = (ev) => {
        ev.stopPropagation();
        if(ev.type==='focusin'||ev.type==='keydown') ev.stopImmediatePropagation();
    };
    document.addEventListener('focusin',(ev)=>{if(ev.target.closest('#custom-floating-menu'))prevent(ev);},true);

    p.innerHTML = `<div style="background:#f8f9fa;color:#495057;padding:8px;margin:-10px -10px 8px -10px;font-size:10px;font-weight:bold;text-align:center;border-bottom:1px solid #eee;">CONFIGURACIÓN CAMBIOS POR PA</div><input id="sam_og" class="sam-input" placeholder="Original (ej. 102-0035)" style="margin-bottom:2px;"><input id="sam_ds" class="sam-input" placeholder="Nuevo (ej. 102-0012)" style="margin-bottom:4px;"><button id="sam_add" style="width:100%;padding:10px;background:#d4edda;color:#155724;border-radius:6px;font-weight:bold;font-size:11px;border:none;cursor:pointer;">AGREGAR CAMBIO LOCAL</button><div style="font-size:10px;font-weight:bold;margin-top:5px;color:#6c757d;">CAMBIOS ACTIVOS:</div><ul id="sam_ul" style="list-style:none;padding:0;margin:0;max-height:140px;overflow-y:auto;background:#fff;border:1px solid #f1f3f5;border-radius:6px;width:100%;"></ul><div style="display:flex;gap:5px;margin-top:5px;"><button id="sam_exp" style="flex:1;padding:6px;background:#e3f2fd;color:#0d47a1;border:none;border-radius:4px;font-size:9px;font-weight:bold;cursor:pointer;">EXPORTAR</button><button id="sam_imp" style="flex:1;padding:6px;background:#fff3cd;color:#856404;border:none;border-radius:4px;font-size:9px;font-weight:bold;cursor:pointer;">IMPORTAR</button></div><button id="sam_back" style="width:100%;margin-top:8px;padding:10px;background:#e9ecef;color:#495057;border-radius:6px;font-weight:bold;font-size:11px;border:none;cursor:pointer;">VOLVER</button>`;
    e.appendChild(p);

    s_view.innerHTML = `<div style="background:#f8f9fa;color:#495057;padding:8px;margin:-10px -10px 8px -10px;font-size:10px;font-weight:bold;text-align:center;border-bottom:1px solid #eee;">FILTRO POR SERVICIO</div><div id="sam_serv_list" style="background:#fff;border:1px solid #f1f3f5;border-radius:6px;width:100%;padding:4px;box-sizing:border-box;"></div><div style="display:flex;gap:4px;margin-top:2px;"><button id="sam_serv_all" style="flex:1;padding:6px 2px;background:#d4edda;color:#155724;border:none;border-radius:4px;font-size:8px;font-weight:bold;cursor:pointer;">MARCAR TODOS</button><button id="sam_serv_clear" style="flex:1;padding:6px 2px;background:#fff3cd;color:#856404;border:none;border-radius:4px;font-size:8px;font-weight:bold;cursor:pointer;">LIMPIAR TODO</button><button id="sam_serv_preset" style="flex:1;padding:6px 2px;background:#e3f2fd;color:#0d47a1;border:none;border-radius:4px;font-size:8px;font-weight:bold;cursor:pointer;">4ºTurno</button></div><button id="sam_serv_back" style="width:100%;margin-top:4px;padding:10px;background:#e9ecef;color:#495057;border-radius:6px;font-weight:bold;font-size:11px;border:none;cursor:pointer;">VOLVER</button>`;
    e.appendChild(s_view);

    p.querySelectorAll('input').forEach(inp => {
        ['keydown','keyup','keypress','focus','blur'].forEach(t => inp.addEventListener(t,(ev) => ev.stopPropagation(),true))
    });

    function v(e,t,n,o_bold,w,f,h){
        const r = document.createElement("button");
        r.innerText = e;
        r.className = "sam-btn";
        r.style.cssText = `padding:${o_bold?"10px":"8px"};background:${t};color:${f||"#333"};border-radius:8px;font-size:${o_bold?"11px":"10px"};font-weight:${o_bold?"bold":"600"};box-shadow: 0 2px 4px rgba(0,0,0,0.05);`;
        if(h){
            r.onmouseenter = () => {
                q.innerText = h;
                q.style.display = "block";
                const rect = r.getBoundingClientRect();
                q.style.left = (rect.right+12)+"px";
                q.style.top = (rect.top)+"px";
            };
            r.onmouseleave = () => q.style.display = "none";
        }
        r.onmousedown = () => r.classList.add("sam-active");
        r.onmouseup = () => r.classList.remove("sam-active");
        r.onclick = n;
        return r;
    }

    // ==========================================
    // DATA ANALYSIS ENGINE
    // ==========================================
    const analyzeTable = () => {
        const j = _baseJQuery || window.$ || window.jQuery;
        if (!j) return { newPatients: [], discharged: [] };

        let dt = null;
        try {
            if (j.fn.dataTable && j('#tbl_resultado').length) {
                dt = j('#tbl_resultado').DataTable();
            }
        } catch(err) {}

        const rows = dt ? dt.rows().nodes() : document.querySelectorAll("#tbl_resultado tbody tr");
        const patientData = {};
        const discharged = [];
        let maxDateVal = 0;

        const parseDate = (dStr) => {
            if (!dStr) return 0;
            let mD = dStr.match(/(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})/);
            if(mD) return new Date(mD[3], mD[2]-1, mD[1]).getTime();
            
            let mY = dStr.match(/(\d{4})[\/\-](\d{1,2})[\/\-](\d{1,2})/);
            if(mY) return new Date(mY[1], mY[2]-1, mY[3]).getTime();
            
            return 0;
        };

        j(rows).each(function() {
            const tr = this;
            
            let dateCell = tr.querySelector('td[data-dt-column="1"]') || tr.cells[1];
            let fichaCell = tr.querySelector('td[data-dt-column="4"]') || tr.cells[4];
            let statusCell = tr.querySelector('td[data-dt-column="8"]') || tr.cells[8];
            
            if(!dateCell || !fichaCell || !statusCell) return;

            let dateStr = dateCell.innerText.trim();
            let patFicha = fichaCell.innerText.trim();
            let typeStr = statusCell.innerText.replace(/\n/g, " ").replace(/\s+/g, " ").trim().toUpperCase();
            
            let btn = tr.querySelector('[onclick^="verDetalle"]');

            if(!patFicha) return;

            let pd = parseDate(dateStr);
            if(pd > maxDateVal) maxDateVal = pd; 

            if(!patientData[patFicha]) {
                patientData[patFicha] = { dates: new Set(), btn: null };
            }
            if(pd > 0) patientData[patFicha].dates.add(pd);
            
            if(btn && !patientData[patFicha].btn) patientData[patFicha].btn = btn;

            if(typeStr === 'HOSPITALIZADO ALTA' || typeStr.includes('HOSPITALIZADO ALTA')) {
                if(!discharged.some(d => d.name === patFicha)) {
                    discharged.push({ name: patFicha, btn: btn });
                }
            }
        });

        const newPatients = [];
        for(let patFicha in patientData) {
            let data = patientData[patFicha];
            if(data.dates.size > 0 && maxDateVal > 0) {
                let hasPriorDate = false;
                let hasMaxDate = false;
                
                data.dates.forEach(pd => {
                    if (pd < maxDateVal) hasPriorDate = true;
                    if (pd === maxDateVal) hasMaxDate = true;
                });
                
                if(!hasPriorDate && hasMaxDate) {
                    newPatients.push({ name: patFicha, btn: data.btn });
                }
            }
        }

        return { newPatients, discharged };
    };

	const updatePatientStats = () => {
	        const analysis = analyzeTable();
	        if(!analysis) return;
	        
	        newPatEl.innerText = `Pacientes nuevos: ${analysis.newPatients.length}`;
	        discPatEl.innerText = `Pacientes de alta: ${analysis.discharged.length}`;
	    };

	const applyPatientFilter = (patientsArray) => {
        if (!patientsArray || patientsArray.length === 0) {
            alert("No hay pacientes en esta categoría.");
            return;
        }
        
        const j = _baseJQuery || window.$ || window.jQuery;
        if (!j || !j.fn.dataTable) return;
        
        const dt = j('#tbl_resultado').DataTable();
        const inp = j('#dt-search-0').length ? j('#dt-search-0') : j('.dataTables_filter input, input[type="search"]').first();
        
        // Extract IDs and join them with regex OR operator '|'
        const ids = patientsArray.map(p => j.fn.dataTable.util ? j.fn.dataTable.util.escapeRegex(p.name) : p.name.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&'));
        const searchStr = ids.join('|');
        
        // Update the visual input box and apply the regex search
        if (inp.length) inp.val(searchStr);
        dt.search(searchStr, true, false).draw();
    	};

    setInterval(updatePatientStats, 5000);
    setTimeout(updatePatientStats, 500);

    let sw = JSON.parse(localStorage.getItem('sam_sw')||'[]');
    const rs = () => {
        const u = document.getElementById('sam_ul');
        if(!u) return;
        u.innerHTML = '';
        
        if(MASTER_PA.length === 0 && sw.length === 0){
            u.innerHTML = '<li style="padding:10px;font-size:10px;color:#adb5bd;text-align:center;">No hay cambios activos</li>';
            return;
        }

        MASTER_PA.forEach((s) => {
            let li = document.createElement('li');
            li.style.cssText = "display:flex;justify-content:space-between;border-bottom:1px solid #f8f9fa;padding:8px;font-size:10px;align-items:center;width:100%;box-sizing:border-box;background:#f4f9ff;";
            li.innerHTML = `<span style="color:#0d47a1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;" title="Desde GitHub">☁️ <b>${s.o}</b> ➞ <b>${s.d}</b></span><span style="color:#adb5bd;font-size:9px;font-weight:bold;padding:0 6px;">GH</span>`;
            u.appendChild(li);
        });

        sw.forEach((s,idx) => {
            let li = document.createElement('li');
            li.style.cssText = "display:flex;justify-content:space-between;border-bottom:1px solid #f8f9fa;padding:8px;font-size:10px;align-items:center;width:100%;box-sizing:border-box;";
            li.innerHTML = `<span style="color:#495057;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">💻 <b>${s.o}</b> ➞ <b>${s.d}</b></span><span style="color:#fa5252;cursor:pointer;font-weight:bold;padding:0 6px;" id="sd_${idx}">✕</span>`;
            u.appendChild(li);
            document.getElementById(`sd_${idx}`).onclick = () => {
                sw.splice(idx,1);
                localStorage.setItem('sam_sw',JSON.stringify(sw));
                rs();
            };
        });
    };

    const cp = (t) => {
        if(navigator.clipboard && navigator.clipboard.writeText){
            navigator.clipboard.writeText(t).then(() => alert("Copiado!")).catch(() => {cpF(t)});
        }else{ cpF(t); }
    };

    const cpF = (t) => {
        const ta = document.createElement("textarea");
        ta.value = t;
        document.body.appendChild(ta);
        ta.select();
        try { document.execCommand('copy'); alert("Código de sincronización copiado (Fallback)."); } 
        catch(err) { alert("Error al copiar."); }
        document.body.removeChild(ta);
    };

    setTimeout(() => {
        document.getElementById('sam_add').onclick = () => {
            let o_v = document.getElementById('sam_og').value.trim(), d_v = document.getElementById('sam_ds').value.trim();
            if(o_v && d_v){
                sw.push({o:o_v,d:d_v});
                localStorage.setItem('sam_sw',JSON.stringify(sw));
                document.getElementById('sam_og').value = ''; document.getElementById('sam_ds').value = '';
                rs();
            }
        };
        document.getElementById('sam_back').onclick = () => { p.style.display = "none"; o.style.display = "flex"; e.style.width = "260px"; e.style.minWidth = "260px"; };
        document.getElementById('sam_exp').onclick = () => { cp(btoa(JSON.stringify(sw))); };
        document.getElementById('sam_imp').onclick = () => {
            const code = prompt("Pegue el código de sincronización aquí:");
            if(code){
                try {
                    const data = JSON.parse(atob(code));
                    if(Array.isArray(data)){
                        sw = data; localStorage.setItem('sam_sw',JSON.stringify(sw));
                        rs(); alert("Sincronización exitosa.");
                    }
                } catch(err) { alert("Código inválido."); }
            }
        };
        document.getElementById('sam_serv_back').onclick = () => { s_view.style.display = "none"; o.style.display = "flex"; e.style.width = "260px"; e.style.minWidth = "260px"; };
        newPatEl.onclick = () => {
            const analysis = analyzeTable();
            applyPatientFilter(analysis.newPatients);
        };
        
        discPatEl.onclick = () => {
            const analysis = analyzeTable();
            applyPatientFilter(analysis.discharged);
        };
        rs();
    },100);

    const as = () => {
        const changed = []; // caller fires 'change' once the quantities are final
        const total_sw = [...MASTER_PA, ...sw];
        if(total_sw.length){
            document.querySelectorAll('select[id^="cbo_farmaco_"]').forEach(sel => {
                let t = sel.options[sel.selectedIndex]?.text||"", v = sel.value||"";
                let m = total_sw.find(s => t.includes(s.o)||v.includes(s.o));
                if(m){
                    let opt = Array.from(sel.options).find(opt => opt.text.includes(m.d)||opt.value.includes(m.d));
                    if(opt){
                        sel.value = opt.value;
                        changed.push(sel);
                    }else{
                        let no = new Option(m.d,m.d,!0,!0);
                        sel.appendChild(no);
                        changed.push(sel);
                    }
                }
            });
        }
        return changed;
    };

    const m_as = () => {
        const total_sw = [...MASTER_PA, ...sw];
        let c = 0;
        if(total_sw.length){
            document.querySelectorAll('select[id^="cbo_farmaco_"]').forEach(sel => {
                let t = sel.options[sel.selectedIndex]?.text||"", v = sel.value||"";
                let m = total_sw.find(s => t.includes(s.o)||v.includes(s.o));
                if(m){
                    let opt = Array.from(sel.options).find(opt => opt.text.includes(m.d)||opt.value.includes(m.d));
                    if(opt){
                        sel.value = opt.value;
                        if(window.jQuery) window.jQuery(sel).trigger('change');
                        c++;
                    }else{
                        let no = new Option(m.d,m.d,!0,!0);
                        sel.appendChild(no);
                        if(window.jQuery) window.jQuery(sel).trigger('change');
                        c++;
                    }
                }
            });
        }
        alert(`Se aplicaron ${c} cambios por PA.`);
    };

    let dt_instance = null;
    const initRegexAndPopulate = () => {
        try {
            var j = _baseJQuery || window.$ || window.jQuery;
            if(!j || !j.fn.dataTable){ alert('jQuery/DataTables no encontrado en el sistema.'); return false; }
            
            dt_instance = j('#tbl_resultado').DataTable();
            var inp = j('#dt-search-0').length ? j('#dt-search-0') : j('.dataTables_filter input, input[type="search"]').first();
            if(!inp.length){ alert('Input de búsqueda no encontrado.'); return false; }
            
            inp.off();
            inp.on('input', function(){ dt_instance.search(this.value, true, false).draw(); });

            let serv_col_idx = null;
            j('#tbl_resultado thead th').each(function(i){
                if(/(SERVICIO|SOLICITANTE)/i.test(j(this).text())) serv_col_idx = i;
            });

            if(serv_col_idx === null) {
                alert("Filtros activados. Sin embargo, no se encontró la columna 'SERVICIO' en la tabla.");
                return false;
            }

            let unique_servs = new Set();
            dt_instance.column(serv_col_idx).data().each(function(val){
                let text = j('<div>').html(val).text().trim();
                if(text) unique_servs.add(text);
            });

            const list = document.getElementById('sam_serv_list');
            list.innerHTML = '';
            
            if(unique_servs.size === 0) {
                list.innerHTML = '<div style="padding:10px;font-size:10px;color:#adb5bd;text-align:center;">No hay servicios en la tabla</div>';
            } else {
                Array.from(unique_servs).sort().forEach((srv, i) => {
                    let div = document.createElement('div');
                    div.style.cssText = "display:flex;align-items:center;gap:6px;font-size:10px;padding:4px;border-bottom:1px solid #f8f9fa;";
                    div.innerHTML = `<input type="checkbox" id="srv_cb_${i}" value="${srv}" class="sam-srv-cb" style="cursor:pointer;margin:0;"><label for="srv_cb_${i}" style="cursor:pointer;flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;margin:0;" title="${srv}">${srv}</label>`;
                    list.appendChild(div);
                });
            }

            const updateSearch = () => {
                let checked = Array.from(document.querySelectorAll('.sam-srv-cb:checked')).map(c => {
                    return j.fn.dataTable.util ? j.fn.dataTable.util.escapeRegex(c.value) : c.value.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&');
                });
                let searchStr = checked.join('|');
                inp.val(searchStr);
                dt_instance.search(searchStr, true, false).draw();
            };

            document.querySelectorAll('.sam-srv-cb').forEach(cb => cb.addEventListener('change', updateSearch));
            
            document.getElementById('sam_serv_clear').onclick = () => {
                document.querySelectorAll('.sam-srv-cb').forEach(cb => cb.checked = false);
                updateSearch();
            };

            document.getElementById('sam_serv_all').onclick = () => {
                document.querySelectorAll('.sam-srv-cb').forEach(cb => cb.checked = true);
                updateSearch();
            };
			document.getElementById('sam_serv_preset').onclick = () => {
			    const presetSet = new Set(PRESET_SERVICES.map(s => s.trim().toUpperCase()));
			    document.querySelectorAll('.sam-srv-cb').forEach(cb => {
			        cb.checked = presetSet.has(cb.value.trim().toUpperCase());
			    });
			    updateSearch();
			};

            return true;
        } catch(err) {
            alert('Error al inicializar filtros: ' + err.message);
            return false;
        }
    };

    // ==========================================
    // MENU ACTIONS ASSEMBLY
    // ==========================================
    o.appendChild(v("FILTROS","#d1ecf1",()=>{
        if(initRegexAndPopulate()) { o.style.display = "none"; s_view.style.display = "flex"; e.style.width = "340px"; e.style.minWidth = "340px"; }
    },!1,null,"#0c5460",null));

    o.appendChild(v("IR A FICHA PACIENTE","#9dc1e6",()=>{
        const n = document.evaluate('//*[@id="collapsePaciente"]/div/div/table/tbody/tr[1]/td[2]', document, null, XPathResult.FIRST_ORDERED_NODE_TYPE, null).singleNodeValue;
        if(n && n.innerText.trim()){
            const cta = n.innerText.trim();
            const titleEl = document.getElementById('titulo_farmacos_hospitalizado');
            let url = `http://10.7.33.28/hlcm6/rceint001.php?id=${cta}`;
            if (titleEl && titleEl.innerText.toLowerCase().includes('hospitalizado')) url = `http://10.7.33.28/hlcm6/atehos003.php?id=${cta}`;
            window.open(url, '_blank');
        } else { alert('No se pudo encontrar el CTACTE.'); }
    },!1,null,"#0d3460","Abre la ficha del paciente"));

    let m_idx = -1;
    o.appendChild(v("SIGUIENTE RECETA (↑)","#e3f2fd",function(){const e=document.querySelectorAll("#tbl_resultado tbody tr");let f=!1,n=(m_idx===-1)?e.length-1:m_idx-1;for(let r=n;r>=0;r--){const i=e[r].cells[2]?e[r].cells[2].innerText.trim():"",o_btn=e[r].querySelector('[onclick^="verDetalle"]');if(o_btn&&i==="EMITIDA"){m_idx=r;o_btn.click();f=!0;break}}if(!f){alert("Inicio de lista alcanzado.");m_idx=-1}},!0,null,"#0d47a1","Busca la siguiente receta emitida hacia arriba"));

    // ==========================================
    // REWRITTEN MULTIPLIER AND SINGLE UNIT LOGIC
    // COMPLETELY SAFE: Does not overwrite core system functions anymore
    // ==========================================
    const multi = (t) => {
        // 1. Force the system to apply its native suggestions first
        document.querySelectorAll('[onclick*="txt_cantidad_qf_"]').forEach((btn) => {
            try { new Function(btn.getAttribute('onclick'))(); } catch(err) {}
        });

        // 2. Wait 50 milliseconds for the system to finish inserting its numbers
        setTimeout(() => {
            // 3. Apply PA changes first, so the single-unit rule checks the substituted drug
            const swapped = as();

            document.querySelectorAll('input.class_valida').forEach(inp => {
                let tr = inp.closest('tr');
                if(!tr) return;

                let sel = tr.querySelector('select[id^="cbo_farmaco_"]');
                let isSingleUnit = false;

                if(sel) {
                    let text = sel.options[sel.selectedIndex]?.text || "";
                    let val = sel.value || "";
                    isSingleUnit = SINGLE_UNIT_MEDS.some(code => text.includes(code) || val.includes(code));
                }

                // If it's a single unit med, force it to 1 and stop
                if(isSingleUnit) {
                    inp.value = "1";
                    if(window.jQuery) window.jQuery(inp).trigger('change');
                } 
                // If it's a normal med, apply math logic
                else {
                    let currentVal = parseFloat(inp.value);
                    if(!isNaN(currentVal) && currentVal > 0) {
                        let baseVal = currentVal;
                        if (baseVal >= 1000) baseVal = Math.ceil(baseVal / 1000);
                        else if (baseVal >= 100) baseVal = 1;
                        
                        inp.value = Math.round(baseVal * t).toString();
                        if(window.jQuery) window.jQuery(inp).trigger('change');
                    }
                }
            });

            // 4. Notify the system of drug changes last, so the lot reload receives the final quantity
            if(window.jQuery) swapped.forEach(sel => window.jQuery(sel).trigger('change'));
        }, 50);
    };

    o.appendChild(v("VALIDAR SUGERIDA","#f1f3f5",()=>multi(1),!1,null,"#495057","Copia la cantidad sugerida a la validada y aplica cambios PA"));

    const rowM = document.createElement("div");
    rowM.style.cssText = "display:flex;gap:6px;width:100%;";
    rowM.appendChild(v("X 2D","#f8f9fa",()=>multi(2),!1,"1","#495057","Multiplica dosis sugerida por 2 y aplica cambios PA"));
    rowM.appendChild(v("X 3D","#f8f9fa",()=>multi(3),!1,"1","#495057","Multiplica dosis sugerida por 3 y aplica cambios PA"));
    rowM.appendChild(v("X 4D","#f8f9fa",()=>multi(4),!1,"1","#495057","Multiplica dosis sugerida por 4 y aplica cambios PA"));
    o.appendChild(rowM);

    o.appendChild(v("VALIDAR Y CERRAR","#d4edda",async()=>{const e=document.getElementById("btn_validar_receta");if(e){e.click();await new Promise(r=>setTimeout(r,500));const t=document.querySelector(".swal2-confirm");if(t)t.click();await new Promise(r=>setTimeout(r,400));const n=document.querySelector('.btn-close[data-bs-dismiss=\"modal\"]');if(n)n.click()}},!0,null,"#155724","Valida y cierra la ventana"));
    o.appendChild(v("VALIDAR URGENCIAS","#d1ecf1",async()=>{const b=document.getElementById("bodega_hospitalizado");if(b){b.value="90";if(typeof seleccionarBodega==="function")seleccionarBodega("90");if(window.jQuery)window.jQuery(b).trigger("change")}await new Promise(r=>setTimeout(r,400));const e=document.getElementById("btn_validar_receta");if(e){e.click();await new Promise(r=>setTimeout(r,500));const t=document.querySelector(".swal2-confirm");if(t)t.click()}},!0,null,"#0c5460","Cambia a Bodega 90 y valida"));
    
	const sep2 = document.createElement("div");
    sep2.className = "sam-separator";
    o.appendChild(sep2);
	
	o.appendChild(v("ENTREGAR Y CERRAR","#c3e6cb",async()=>{const sel=document.getElementById("cbo_receta_estado");if(sel){sel.value="3";if(window.jQuery)window.jQuery(sel).trigger("change")}await new Promise(r=>setTimeout(r,400));const e=document.getElementById("btn_entregar_receta");if(e){e.click();await new Promise(r=>setTimeout(r,1200));const t=document.querySelector(".swal2-confirm");if(t)t.click();await new Promise(r=>setTimeout(r,1000));const n=document.querySelector('.btn-close[data-bs-dismiss=\"modal\"]');if(n)n.click()}},!0,null,"#1b5e20","Cambia a estado entrega total y finaliza"));
    o.appendChild(v("LIMPIAR ENTREGAS (0)","#fff3cd",()=>{document.querySelectorAll('input').forEach(e=>{if(/^txt_lote_cantidad_\d+_\d+$/.test(e.id)){e.value="0";if(window.jQuery)window.jQuery(e).trigger("change");}})},!1,null,"#856404","Deja todas las cantidades de entrega en 0"));
	
    o.appendChild(v("DESVALIDAR TODO","#f8f9fa",async()=>{var j = _baseJQuery || window.$ || window.jQuery;const e=document.querySelectorAll('[onclick^="desvalidar_fila"]');if(0===e.length||!confirm(`¿Desvalidar ${e.length} ítems?`))return;const t=document.createElement("div");t.innerHTML='<div style="position:fixed;top:0;left:0;width:100%;height:100%;background:rgba(255,255,255,0.8);backdrop-filter:blur(4px);color:#333;display:flex;flex-direction:column;align-items:center;justify-content:center;z-index:9999999;"><h3>Procesando...</h3><p>Item <span id="b-cnt">0</span> de '+e.length+"</p></div>",document.body.appendChild(t);const o_form=document.getElementById("guardarRecetaHospitalizado");let r_ajax;for(let i=0;i<e.length;i++){const l=e[i].getAttribute("onclick").match(/\d+/);if(!l)continue;const a=new FormData(o_form);a.set("modo","3");a.set("txt_safat038",l[0]);try{r_ajax=await j.ajax({url:"receta501.php",type:"post",data:a,cache:!1,contentType:!1,processData:!1,dataType:"html"});document.getElementById("b-cnt").innerText=i+1}catch(err){}}t.remove();if(r_ajax){j("#div_resultado").html(r_ajax)}},!1,null,"#6c757d","Elimina todas las validaciones actuales"));
    o.appendChild(v("DESVALIDAR SELECCIONADOS","#f8f9fa",async()=>{var j = _baseJQuery || window.$ || window.jQuery;const checkedCBs=document.querySelectorAll('.sam-row-cb:checked');const e=Array.from(checkedCBs).map(cb=>cb.closest('tr').querySelector('[onclick^="desvalidar_fila"]')).filter(Boolean);if(0===e.length){alert("No hay ítems seleccionados.");return;}if(!confirm(`¿Desvalidar ${e.length} ítems seleccionados?`))return;const t=document.createElement("div");t.innerHTML='<div style="position:fixed;top:0;left:0;width:100%;height:100%;background:rgba(255,255,255,0.8);backdrop-filter:blur(4px);color:#333;display:flex;flex-direction:column;align-items:center;justify-content:center;z-index:9999999;"><h3>Procesando...</h3><p>Item <span id="b-cnt">0</span> de '+e.length+"</p></div>",document.body.appendChild(t);const o_form=document.getElementById("guardarRecetaHospitalizado");let r_ajax;for(let i=0;i<e.length;i++){const l=e[i].getAttribute("onclick").match(/\d+/);if(!l)continue;const a=new FormData(o_form);a.set("modo","3");a.set("txt_safat038",l[0]);try{r_ajax=await j.ajax({url:"receta501.php",type:"post",data:a,cache:!1,contentType:!1,processData:!1,dataType:"html"});document.getElementById("b-cnt").innerText=i+1}catch(err){}}t.remove();if(r_ajax){j("#div_resultado").html(r_ajax)}},!1,null,"#6c757d","Elimina solo las validaciones marcadas con el checkbox"));

    const rowR = document.createElement("div");
    rowR.style.cssText = "display:flex;gap:6px;width:100%;";
    rowR.appendChild(v("RECHAZAR (DUP)","#f8d7da",()=>rej(4,"Duplicada",!0),!1,"1","#721c24","Rechazo rápido por duplicidad"));
    rowR.appendChild(v("RECHAZAR (EXP)","#fff3cd",()=>rej(10,"Vigencia expirada",!0),!1,"1","#856404","Rechazo rápido por receta expirada"));
    o.appendChild(rowR);
    o.appendChild(v("REABRIR PARA EDITAR","#e2e3e5",()=>rej(1,"Reapertura por corrección",!1),!1,null,"#383d41","Reabre la receta sin cerrar la ventana"));

    o.appendChild(v("FIX STOCK NEGATIVO","#fde2e4",()=>{var h=document.querySelectorAll('input[type=\"hidden\"][id^=\"txt_disponible_\"]');var count=0;h.forEach(function(i){var v=parseFloat(i.value);if(!isNaN(v)&&v<0){i.value=Math.abs(v);count++}});if(count>0)alert('Corregidos '+count+' negativos.');else alert('No hay negativos.')},!1,null,"#a35a5a","Convierte stock negativo en positivo"));
    
	const sep = document.createElement("div");
	sep.className = "sam-separator";
	o.appendChild(sep);
    
	const rowC = document.createElement("div");
    rowC.style.cssText = "display:flex;gap:6px;width:100%;margin-top:4px;";
    rowC.appendChild(v("⚙️ CONFIG PA","#e3f2fd",()=>{o.style.display="none";p.style.display="flex";e.style.width="340px";e.style.minWidth="340px";rs();},!1,"1","#0d47a1","Configuración de cambios automáticos por PA"));
    rowC.appendChild(v("🔄 APLICAR PA","#d1ecf1",m_as,!1,"1","#0c5460","Ejecuta los cambios configurados ahora"));
    o.appendChild(rowC);

	// --- 1. BOTÓN PRINCIPAL (En el menú principal 'o') ---
    const btnMenuTraspasos = document.createElement("button");
    btnMenuTraspasos.className = "asst-btn";
    btnMenuTraspasos.style.cssText = "width:100%;margin-top:8px;padding:10px;background:#17a2b8;color:#fff;border-radius:6px;font-weight:bold;font-size:11px;border:none;cursor:pointer;";
    btnMenuTraspasos.innerText = "MENÚ TRASPASOS";

    // --- 2. CONTENEDOR VISTA TRASPASOS (Estilo Filtro por Servicio) ---
    const traspasosView = document.createElement("div");
    traspasosView.style.cssText = "display:none;flex-direction:column;gap:8px;";

    // Encabezado de sección centrado
    const sectionTitle = document.createElement("div");
    sectionTitle.style.cssText = "text-align:center;font-weight:bold;font-size:11px;color:#495057;padding:4px 0;text-transform:uppercase;letter-spacing:0.5px;";
    sectionTitle.innerText = "OPCIONES DE TRASPASO";

    // Grid de opciones de 2 columnas
    const gridT = document.createElement("div");
    gridT.style.cssText = "display:grid;grid-template-columns:1fr 1fr;gap:8px;";

    // Botón 1: Carga Tabla (Verde pastel)
    const btnCargaTabla = document.createElement("button");
    btnCargaTabla.style.cssText = "padding:10px 6px;margin:6px;background:#d4edda;color:#155724;border:none;border-radius:6px;font-weight:bold;font-size:10px;text-transform:uppercase;cursor:pointer;";
    btnCargaTabla.innerText = "CARGA TABLA";
    btnCargaTabla.onclick = async () => {
        const d = prompt("Pegue los datos de la tabla aquí:");
        if (!d) return;

        const rows = d.trim().split("\n").map(r => r.split(/\t/));
        const nuke = () => {
            document.querySelectorAll(".GB_overlay, .GB_window, #GB_overlay, #GB_window, .greybox").forEach(el => el.remove());
            document.body.style.overflow = "auto";
        };

        for (let i = 0; i < rows.length; i++) {
            nuke();
            const id = i + 1;
            const [prod, qty] = rows[i];

            let desc = document.getElementById("descripcion" + id);
            if (!desc) {
                if (typeof agregar === "function") agregar();
                else document.querySelector(".button_send")?.click();

                await new Promise(r => setTimeout(r, 400));
                desc = document.getElementById("descripcion" + id);
            }

            if (desc && prod) {
                desc.focus();
                desc.value = prod.trim();
                const ev = { bubbles: true, key: "Enter", code: "Enter", keyCode: 13 };
                desc.dispatchEvent(new KeyboardEvent("keydown", ev));
                desc.dispatchEvent(new KeyboardEvent("keypress", ev));
            }

            await new Promise(r => setTimeout(r, 1200));
            nuke();

            const cant = document.getElementById("cantidad" + id);
            if (cant && qty) {
                cant.focus();
                cant.value = qty.trim();
                cant.dispatchEvent(new Event("blur", { bubbles: true }));
            }

            await new Promise(r => setTimeout(r, 200));
        }
        alert("¡Proceso finalizado!");
    };

    // Botón 2: Por Pedido (Azul pastel)
    const btnCargaPedido = document.createElement("button");
    btnCargaPedido.style.cssText = "padding:10px 6px;margin:6px;background:#d0e1fd;color:#0c4a6e;border:none;border-radius:6px;font-weight:bold;font-size:10px;text-transform:uppercase;cursor:pointer;";
    btnCargaPedido.innerText = "VER ENTREGAS";
    btnCargaPedido.onclick = () => {
        const num = prompt("Ingrese el número de pedido:");
        if (num && /^\d+$/.test(num.trim())) {
            window.location.href = `http://10.7.33.28/hlcm6/mapedi008.php?act=${num.trim()}`;
        } else if (num) {
            alert("Por favor, ingrese un número válido.");
        }
    };

    // Botón VOLVER inferior (Gris completo)
    const btnVolverT = document.createElement("button");
    btnVolverT.innerText = "VOLVER";
    btnVolverT.style.cssText = "width:90%;padding:10px 10px;margin:10px ;background:#e9ecef;color:#495057;border:none;border-radius:6px;font-weight:bold;font-size:11px;text-transform:uppercase;cursor:pointer;margin-top:4px;";
    btnVolverT.onclick = () => {
        traspasosView.style.display = "none";
        o.style.display = "flex"; // Regresa al menú principal
    };

    // --- 3. ENSAMBLAJE ---
    gridT.appendChild(btnCargaTabla);
    gridT.appendChild(btnCargaPedido);

    traspasosView.appendChild(sectionTitle);
    traspasosView.appendChild(gridT);
    traspasosView.appendChild(btnVolverT);

    // Evento de apertura
    btnMenuTraspasos.onclick = () => {
        o.style.display = "none";
        traspasosView.style.display = "flex";
    };

    // Agregar a contenedores de la UI
    o.appendChild(btnMenuTraspasos);
    e.appendChild(traspasosView);

    document.body.appendChild(e);

    const rej = async(c,m,ac) => {
        var j = _baseJQuery || window.$ || window.jQuery;
        const f = () => {
            const b = Array.from(document.querySelectorAll('a.dropdown-item')).find(a=>a.getAttribute('onclick')?.includes('rechazar('+c+')'));
            if(b){ b.click(); return !0; }
            if(typeof rechazar==='function'){ rechazar(c); return !0; }
            return !1;
        };
        if(f()){
            let a = 0;
            const i = setInterval(async()=>{
                const t = document.getElementById("txa_motivo"), s = document.getElementById("cbo_accion");
                if(t && s){
                    clearInterval(i);
                    s.value = c.toString();
                    if(window.jQuery) j(s).trigger("change");
                    t.value = m;
                    if(typeof validar_receta506==='function'){
                        validar_receta506();
                        await new Promise(r=>setTimeout(r,800));
                        const confirm_btn = document.querySelector(".swal2-confirm");
                        if(confirm_btn) confirm_btn.click();
                        if(ac){
                            await new Promise(r=>setTimeout(r,600));
                            const cl = document.querySelector('.btn-close[data-bs-dismiss=\"modal\"]');
                            if(cl) cl.click();
                        }
                    }
                }
                if(++a>20) clearInterval(i);
            },100);
        } else alert("Error al abrir rechazo.");
    };

// ==========================================
    // INJECT DOSIS / KG COLUMN LOGIC (MG / GR ONLY)
    // ==========================================
    function processDosisPeso() {
        // Look for any active/visible modal container
        const modal = document.querySelector('#modalValidacion, .modal.show, .modal.in, #div_resultado');
        if (!modal) return;

        // Prevent duplicate injection if header already exists
        if (modal.querySelector('.dosis-peso-injected')) return;

        // 1. Extract Patient Weight
        let patientWeight = null;
        const allThs = modal.querySelectorAll('th, td');
        for (let el of allThs) {
            const text = el.textContent.trim().toUpperCase();
            if (text === 'PESO' || text.startsWith('PESO')) {
                const nextTd = el.nextElementSibling;
                if (nextTd) {
                    const valMatch = nextTd.textContent.replace(',', '.').match(/[\d\.]+/);
                    if (valMatch) {
                        patientWeight = parseFloat(valMatch[0]);
                        break;
                    }
                }
            }
        }

        if (!patientWeight || isNaN(patientWeight) || patientWeight <= 0) return;

        // 2. Locate Header Row and Column Indices (Accent-Insensitive)
        const headers = modal.querySelectorAll('th');
        let headerRow = null;
        let viaIndex = -1;
        let dosisIndex = -1;

        headers.forEach(th => {
            const cleanText = th.textContent.trim().toUpperCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
            if (cleanText.includes('VIA')) {
                headerRow = th.parentElement;
            }
        });

        if (!headerRow) return;

        Array.from(headerRow.children).forEach((child, idx) => {
            const cleanText = child.textContent.trim().toUpperCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
            if (cleanText.includes('VIA')) viaIndex = idx;
            if (cleanText.includes('DOSIS')) dosisIndex = idx;
        });

        if (viaIndex === -1 || dosisIndex === -1) return;

        // 3. Inject New Column Header
        const newTh = document.createElement('th');
        newTh.className = "text-center text-info dosis-peso-injected";
        newTh.style.cssText = "white-space:nowrap; background-color:#4b5880;";
        newTh.textContent = "DOSIS / KG";
        headerRow.insertBefore(newTh, headerRow.children[viaIndex + 1]);

        // 4. Inject Calculated Value Cells into Rows
        const tbody = headerRow.closest('table')?.querySelector('tbody');
        if (!tbody) return;

        tbody.querySelectorAll('tr').forEach(row => {
            const cells = row.children;
            if (cells.length > viaIndex) {
                const newTd = document.createElement('td');
                newTd.className = "text-center";
                newTd.style.cssText = "color:#6c757d; background-color:#ffffff; vertical-align:middle;";

                const dosisCell = cells[dosisIndex];
                if (dosisCell) {
                    const dosisText = dosisCell.textContent.trim().replace(',', '.');
                    const match = dosisText.match(/([\d\.]+)\s*([a-zA-Z]+)?/);

                    if (match) {
                        const dosisValue = parseFloat(match[1]);
                        const unitStr = (match[2] || '').toLowerCase().trim();

                        const isMg = ['mg', 'mgs', 'miligramo'].includes(unitStr);
                        const isG = ['g', 'gr', 'grs', 'gramo', 'gramos'].includes(unitStr);

                        if (!isNaN(dosisValue) && (isMg || isG)) {
                            // Multiply by 1000 if dose is in grams
                            const dosisInMg = isG ? dosisValue * 1000 : dosisValue;
                            const calc = (dosisInMg / patientWeight).toFixed(2);
                            newTd.textContent = `${calc} mg/kg`;
                        } else {
                            newTd.textContent = "-";
                        }
                    } else {
                        newTd.textContent = "-";
                    }
                } else {
                    newTd.textContent = "-";
                }

                row.insertBefore(newTd, cells[viaIndex + 1]);
            }
        });
    }

    // ==========================================
    // FRACCIONABLE ROW HIGHLIGHT (idempotent: .sam-fraccionable / .sam-frac-badge)
    // ==========================================
    function processFraccionables() {
        document.querySelectorAll('select[id^="cbo_farmaco_"]').forEach(sel => {
            const tr = sel.closest('tr');
            if (!tr) return;

            // Match the med code from the selected value, falling back to the option text
            const selText = sel.options[sel.selectedIndex]?.text || "";
            const m = (sel.value || "").match(/\d{3}-\d{4}/) || selText.match(/\d{3}-\d{4}/);
            const isFrac = !!m && FRACCIONABLES.has(m[0]);
            const badge = tr.querySelector('.sam-frac-badge');

            if (isFrac) {
                tr.classList.add('sam-fraccionable');
                if (!badge) {
                    const td = sel.closest('td');
                    if (td) {
                        const b = document.createElement('div');
                        b.className = 'sam-frac-badge';
                        b.textContent = 'Fraccionable';
                        td.appendChild(b);
                    }
                }
            } else {
                // The med may have been swapped (e.g. PA change), so clean up stale marks
                tr.classList.remove('sam-fraccionable');
                if (badge) badge.remove();
            }
        });
    }

    // ==========================================
    // COMBINED BACKGROUND INTERVAL
    // ==========================================
    setInterval(() => {
        // A. Handle SEL. checkboxes on unvalidation table
        document.querySelectorAll('[onclick^="desvalidar_fila"]').forEach(btn => {
            const tr = btn.closest('tr');
            if (tr && !tr.querySelector('.sam-row-cb')) {
                const table = tr.closest('table');
                if (table) {
                    const theadTr = table.querySelector('thead tr');
                    if (theadTr && !theadTr.querySelector('.sam-th-cb')) {
                        const th = document.createElement('th');
                        th.className = 'sam-th-cb'; 
                        th.innerText = 'Sel.'; 
                        th.style.cssText = 'text-align:center;width:40px;';
                        theadTr.appendChild(th);
                    }
                }
                const td = document.createElement('td');
                td.style.cssText = 'text-align:center;vertical-align:middle;';
                td.innerHTML = '<input type="checkbox" class="sam-row-cb" style="width:16px;height:16px;cursor:pointer;">';
                tr.appendChild(td);
            }
        });

        // B. Handle live DOSIS / KG calculation inside validation modal
        processDosisPeso();

        // B2. Highlight rows for meds the IV compound unit can prepare
        processFraccionables();

        // C. Re-fit the title-bar Christmas lights if the bar width changed
        buildLights();
        buildTree();

        // D. Multi-day warning banner + button highlight
        updateDaysWarning();

    }, 1000);

// ==========================================
    // KEYBOARD SHORTCUTS
    // ==========================================
    document.addEventListener('keydown', (e) => {
        // Prevent shortcuts from triggering while typing in text boxes
        //if (['INPUT', 'TEXTAREA'].includes(document.activeElement.tagName)) return;

        // Helper to find and click our floating menu buttons by text
        const clickMenuBtn = (searchText) => {
            const btn = Array.from(document.querySelectorAll('.sam-btn'))
                             .find(b => b.textContent.toUpperCase().includes(searchText));
            if (btn) btn.click();
        };

        // 1. Alt + Up Arrow -> Siguiente Receta
        if (e.altKey && e.key === 'ArrowUp') {
            e.preventDefault();
            clickMenuBtn('SIGUIENTE RECETA');
        }
        // 2. Alt + 1 -> Validar Sugerida
        else if (e.altKey && e.key === '1') {
            e.preventDefault();
            clickMenuBtn('VALIDAR SUGERIDA');
        }
        // 3. Alt + 2 -> X 2D
        else if (e.altKey && e.key === '2') {
            e.preventDefault();
            clickMenuBtn('X 2D');
        }
        // 4. Alt + 3 -> X 3D
        else if (e.altKey && e.key === '3') {
            e.preventDefault();
            clickMenuBtn('X 3D');
        }
        // 5. Alt + 4 -> X 4D
        else if (e.altKey && e.key === '4') {
            e.preventDefault();
            clickMenuBtn('X 4D');
        }
		// 9. Ctrl + Alt + Enter -> Entregar y cerrar
        else if (e.altKey && e.ctrlKey && e.key === 'Enter') {
            e.preventDefault();
            clickMenuBtn('ENTREGAR Y CERRAR');
        }
        // 6. Shift + Enter -> Validar Urgencias
        else if (e.shiftKey && e.key === 'Enter') {
            e.preventDefault();
            clickMenuBtn('VALIDAR URGENCIAS');
        }
        // 7. Alt + Enter -> Validar y Cerrar
        else if (e.altKey && e.key === 'Enter') {
            e.preventDefault();
            clickMenuBtn('VALIDAR Y CERRAR');
        }
        // 8. Alt + º (Key to the left of 1) -> Limpiar Entregas (0)
        // Uses e.code = 'Backquote' to catch the physical key regardless of OS language layout
        else if (e.altKey && (e.key === 'º' || e.key === 'ª' || e.code === 'Backquote')) {
            e.preventDefault();
            clickMenuBtn('LIMPIAR ENTREGAS');
		}
        // 10. Existing Ctrl + Enter -> Default Primary Button
        else if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
            e.preventDefault();
            const targetBtn = document.querySelector('a[id^="agregar_"][title="Entregar Receta"]') 
                           || document.querySelector('a[id^="agregar_"]')
                           || document.querySelector('a[onclick*="verDetalle"]');
            if (targetBtn) targetBtn.click();
        }
    });

})();
