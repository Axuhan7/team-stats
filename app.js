(() => {
  "use strict";

  /** Sample rows matching docs/team-stats.xlsx 「每日录入」 */
  const DAILY = [
    {
      date: "2026-12-05",
      leader: "张伟",
      totalIn: 48,
      unheld: 6,
      levels: [
        { in: 18, share: 12 },
        { in: 14, share: 8 },
        { in: 8, share: 4 },
        { in: 4, share: 2 },
        { in: 2, share: 1 },
      ],
      recorder: "运营-小陈",
      note: "【样本】周报示例数据",
      id: "c554f58f-234e-51b5-9e43-477b2f133106",
      sample: true,
    },
    {
      date: "2026-12-05",
      leader: "李娜",
      totalIn: 36,
      unheld: 5,
      levels: [
        { in: 14, share: 9 },
        { in: 10, share: 5 },
        { in: 6, share: 3 },
        { in: 3, share: 1 },
        { in: 1, share: 0 },
      ],
      recorder: "运营-小陈",
      note: "【样本】周报示例数据",
      id: "0cc2d5c2-0038-5fd1-b992-f6932f0db6af",
      sample: true,
    },
    {
      date: "2026-12-06",
      leader: "张伟",
      totalIn: 50,
      unheld: 5,
      levels: [
        { in: 19, share: 14 },
        { in: 15, share: 9 },
        { in: 9, share: 5 },
        { in: 4, share: 2 },
        { in: 2, share: 1 },
      ],
      recorder: "运营-小王",
      note: "【样本】次日对比示例",
      id: "1cda1192-fa5d-5df8-8c29-ec1e8767ce5f",
      sample: true,
    },
  ];

  const pct = (n, d) => (d === 0 ? null : n / d);
  const fmtPct = (v) => (v == null ? "—" : `${(v * 100).toFixed(1)}%`);
  const fmtNum = (n) => String(n);

  function enrich(row) {
    const levelIn = row.levels.reduce((s, l) => s + l.in, 0);
    const levelShare = row.levels.reduce((s, l) => s + l.share, 0); // 有效成功
    return {
      ...row,
      levelIn,
      levelShare,
      unheldRate: pct(row.unheld, row.totalIn),
      levelRates: row.levels.map((l) => pct(l.share, l.in)),
      overallRate: pct(levelShare, levelIn),
      density: pct(levelShare, row.totalIn),
      gap: row.totalIn - levelIn,
    };
  }

  const rows = DAILY.map(enrich);

  function rollupLeaders(data) {
    const map = new Map();
    for (const r of data) {
      if (!map.has(r.leader)) {
        map.set(r.leader, {
          leader: r.leader,
          days: 0,
          totalIn: 0,
          unheld: 0,
          levelIn: 0,
          levelShare: 0,
          levels: Array.from({ length: 5 }, () => ({ in: 0, share: 0 })),
        });
      }
      const t = map.get(r.leader);
      t.days += 1;
      t.totalIn += r.totalIn;
      t.unheld += r.unheld;
      t.levelIn += r.levelIn;
      t.levelShare += r.levelShare;
      r.levels.forEach((l, i) => {
        t.levels[i].in += l.in;
        t.levels[i].share += l.share;
      });
    }
    return [...map.values()].map((t) => ({
      ...t,
      overallRate: pct(t.levelShare, t.levelIn),
      density: pct(t.levelShare, t.totalIn),
    }));
  }

  function rollupDates(data) {
    const map = new Map();
    for (const r of data) {
      if (!map.has(r.date)) {
        map.set(r.date, {
          date: r.date,
          teams: 0,
          totalIn: 0,
          unheld: 0,
          levelIn: 0,
          levelShare: 0,
        });
      }
      const t = map.get(r.date);
      t.teams += 1;
      t.totalIn += r.totalIn;
      t.unheld += r.unheld;
      t.levelIn += r.levelIn;
      t.levelShare += r.levelShare;
    }
    return [...map.values()]
      .sort((a, b) => a.date.localeCompare(b.date))
      .map((t) => ({
        ...t,
        overallRate: pct(t.levelShare, t.levelIn),
        density: pct(t.levelShare, t.totalIn),
      }));
  }

  function rollupLevels(data) {
    const levels = Array.from({ length: 5 }, (_, i) => ({
      name: `${i + 1}级`,
      in: 0,
      share: 0,
    }));
    for (const r of data) {
      r.levels.forEach((l, i) => {
        levels[i].in += l.in;
        levels[i].share += l.share;
      });
    }
    return levels.map((l) => ({ ...l, rate: pct(l.share, l.in) }));
  }

  const leaders = rollupLeaders(rows);
  const dates = rollupDates(rows);
  const levels = rollupLevels(rows);

  function renderKpis() {
    const totalShare = rows.reduce((s, r) => s + r.levelShare, 0);
    const totalLevelIn = rows.reduce((s, r) => s + r.levelIn, 0);
    const totalIn = rows.reduce((s, r) => s + r.totalIn, 0);
    const items = [
      { label: "样本行数", value: fmtNum(rows.length) },
      { label: "总在仓合计", value: fmtNum(totalIn) },
      { label: "有效成功合计", value: fmtNum(totalShare) },
      { label: "整体有效分享率", value: fmtPct(pct(totalShare, totalLevelIn)) },
    ];
    document.getElementById("kpi-grid").innerHTML = items
      .map(
        (it) =>
          `<article class="kpi"><span class="label">${it.label}</span><span class="value">${it.value}</span></article>`
      )
      .join("");
  }

  function renderDailyTable() {
    const head = [
      "日期",
      "负责人",
      "总在仓",
      "未持仓",
      "未持仓占比",
      "1级在仓/分享",
      "2级",
      "3级",
      "4级",
      "5级",
      "各层在仓",
      "有效成功",
      "整体有效分享率",
    ];
    const thead = document.querySelector("#daily-table thead");
    const tbody = document.querySelector("#daily-table tbody");
    thead.innerHTML = `<tr>${head.map((h) => `<th>${h}</th>`).join("")}</tr>`;
    tbody.innerHTML = rows
      .map((r) => {
        const levelCells = r.levels
          .map((l, i) => {
            const rate = fmtPct(r.levelRates[i]);
            return `<td>${l.in}/${l.share}<div class="pct">${rate}</div></td>`;
          })
          .join("");
        const sample = r.sample ? `<span class="sample-tag">样本</span>` : "";
        return `<tr>
          <td>${r.date}</td>
          <td>${r.leader}${sample}</td>
          <td>${r.totalIn}</td>
          <td>${r.unheld}</td>
          <td class="pct">${fmtPct(r.unheldRate)}</td>
          ${levelCells}
          <td>${r.levelIn}</td>
          <td><strong>${r.levelShare}</strong></td>
          <td class="pct">${fmtPct(r.overallRate)}</td>
        </tr>`;
      })
      .join("");
  }

  function renderBars(el, items, labelKey) {
    const maxIn = Math.max(...items.map((i) => i.in), 1);
    el.innerHTML = items
      .map((item) => {
        const inW = (item.in / maxIn) * 100;
        const shareW = (item.share / maxIn) * 100;
        return `<div class="bar-row">
          <div class="name">${item[labelKey]}</div>
          <div class="track" aria-hidden="true">
            <span class="seg in" style="width:0%" data-w="${inW}"></span>
            <span class="seg share" style="width:0%" data-w="${shareW}"></span>
          </div>
          <div class="bar-meta">${item.in} / ${item.share} · ${fmtPct(item.rate ?? pct(item.share, item.in))}</div>
        </div>`;
      })
      .join("");

    requestAnimationFrame(() => {
      el.querySelectorAll(".seg").forEach((seg) => {
        seg.style.width = `${seg.dataset.w}%`;
      });
    });
  }

  function renderLeaderTable() {
    const thead = document.querySelector("#leader-table thead");
    const tbody = document.querySelector("#leader-table tbody");
    thead.innerHTML =
      "<tr><th>负责人</th><th>天数</th><th>在仓</th><th>有效成功</th><th>整体有效分享率</th></tr>";
    tbody.innerHTML = leaders
      .map(
        (l) => `<tr>
        <td>${l.leader}</td>
        <td>${l.days}</td>
        <td>${l.levelIn}</td>
        <td>${l.levelShare}</td>
        <td class="pct">${fmtPct(l.overallRate)}</td>
      </tr>`
      )
      .join("");
  }

  function renderDateTable() {
    const thead = document.querySelector("#date-table thead");
    const tbody = document.querySelector("#date-table tbody");
    thead.innerHTML =
      "<tr><th>日期</th><th>团队数</th><th>在仓</th><th>有效成功</th><th>整体有效分享率</th></tr>";
    tbody.innerHTML = dates
      .map(
        (d) => `<tr>
        <td>${d.date}</td>
        <td>${d.teams}</td>
        <td>${d.levelIn}</td>
        <td>${d.levelShare}</td>
        <td class="pct">${fmtPct(d.overallRate)}</td>
      </tr>`
      )
      .join("");
  }

  function wireDownloadFallback() {
    const btn = document.getElementById("btn-xlsx");
    btn.addEventListener("click", async (e) => {
      // Some mobile browsers ignore download attr for cross-origin; same-origin should work.
      // Extra fetch+blob fallback improves iOS Safari behavior.
      if (!/iPhone|iPad|iPod|Android/i.test(navigator.userAgent)) return;
      e.preventDefault();
      try {
        const res = await fetch("./data/team-stats.xlsx");
        const blob = await res.blob();
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = "team-stats.xlsx";
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1500);
      } catch (_) {
        window.location.href = btn.href;
      }
    });
  }

  renderKpis();
  renderDailyTable();
  renderBars(
    document.getElementById("level-bars"),
    levels.map((l) => ({ ...l, label: l.name })),
    "name"
  );
  renderBars(
    document.getElementById("leader-bars"),
    leaders.map((l) => ({
      name: l.leader,
      in: l.levelIn,
      share: l.levelShare,
      rate: l.overallRate,
    })),
    "name"
  );
  renderBars(
    document.getElementById("date-bars"),
    dates.map((d) => ({
      name: d.date.slice(5),
      in: d.levelIn,
      share: d.levelShare,
      rate: d.overallRate,
    })),
    "name"
  );
  renderLeaderTable();
  renderDateTable();
  wireDownloadFallback();
})();
