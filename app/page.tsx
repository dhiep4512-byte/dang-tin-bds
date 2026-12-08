"use client";

import Image from "next/image";
import { type ChangeEvent, useEffect, useState } from "react";

type RowMap = Record<string, string>;

type PublishTarget = { pageId: string; token: string };

const defaultTemplate = `🏠 BÁN NHÀ {Tên đường} – {Quận}
📐 Diện tích: {Diện tích}m² x {Tầng} tầng
↔️ Mặt tiền: {Mặt tiền}m
💰 Giá: {Giá} tỷ
📞 Liên hệ: [điền SĐT của bạn]
---
🔥 Cần bán nhanh nhà phố {Tên đường}, {Quận}!
Nhà {Tầng} tầng, diện tích {Diện tích}m², mặt tiền {Mặt tiền}m.
Giá chỉ {Giá} tỷ.
Ib hoặc gọi ngay: [điền SĐT của bạn]
---
✅ Nhà đẹp {Quận} – đường {Tên đường}
• {Diện tích}m², {Tầng} tầng, mặt tiền {Mặt tiền}m
• Giá chào: {Giá} tỷ
Xem nhà thiện chí, liên hệ: [điền SĐT của bạn]`;

const sampleRows: RowMap[] = [
  {
    "Tên đường": "Lê Văn Lương",
    Quận: "Thanh Xuân",
    "Diện tích": "72",
    Tầng: "4",
    "Mặt tiền": "5",
    Giá: "6.8",
    "Ảnh": "https://images.unsplash.com/photo-1568605114967-8130f3a36994?auto=format&fit=crop&w=1200&q=80"
  },
  {
    "Tên đường": "Nguyễn Trãi",
    Quận: "Hai Bà Trưng",
    "Diện tích": "88",
    Tầng: "5",
    "Mặt tiền": "6",
    Giá: "8.1",
    "Ảnh": "https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&w=1200&q=80"
  },
  {
    "Tên đường": "Đường Hoàng Quốc Việt",
    Quận: "Cầu Giấy",
    "Diện tích": "96",
    Tầng: "6",
    "Mặt tiền": "7",
    Giá: "9.6",
    "Ảnh": "https://images.unsplash.com/photo-1494526585095-c41746248156?auto=format&fit=crop&w=1200&q=80"
  },
];

const galleryImages = [
  "https://images.unsplash.com/photo-1568605114967-8130f3a36994?auto=format&fit=crop&w=1200&q=80",
  "https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&w=1200&q=80",
  "https://images.unsplash.com/photo-1494526585095-c41746248156?auto=format&fit=crop&w=1200&q=80",
  "https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?auto=format&fit=crop&w=1200&q=80",
];

function parseCSV(text: string) {
  const rows: string[][] = [];
  let currentRow: string[] = [];
  let currentCell = "";
  let inQuotes = false;

  const pushCell = () => {
    currentRow.push(currentCell);
    currentCell = "";
  };

  const pushRow = () => {
    if (currentRow.some((v) => (v || "").trim() !== "")) {
      rows.push(currentRow);
    }
    currentRow = [];
  };

  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];

    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          currentCell += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        currentCell += ch;
      }
      continue;
    }

    if (ch === '"') {
      inQuotes = true;
      continue;
    }

    if (ch === ",") {
      pushCell();
      continue;
    }

    if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && text[i + 1] === "\n") i += 1;
      pushCell();
      pushRow();
      continue;
    }

    currentCell += ch;
  }

  if (currentCell.length > 0 || currentRow.length > 0) {
    pushCell();
    pushRow();
  }

  return rows;
}

function extractSheetId(url: string) {
  const match = url.match(/\/d\/([A-Za-z0-9-_]+)/);
  return match ? match[1] : null;
}

function fillTemplate(template: string, row: RowMap) {
  return template
    .replace(/\{([^{}]+)\}/g, (_, key: string) => {
      const trimmed = key.trim();
      return trimmed in row ? row[trimmed] ?? "" : `{${trimmed}}`;
    })
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function getTemplates(rawTemplate: string) {
  const segments = rawTemplate
    .split(/^---\s*$/m)
    .map((segment) => segment.trim())
    .filter(Boolean);

  return segments.length ? segments : [rawTemplate.trim()].filter(Boolean);
}

async function copyText(value: string) {
  try {
    await navigator.clipboard.writeText(value);
  } catch {
    const area = document.createElement("textarea");
    area.value = value;
    document.body.appendChild(area);
    area.select();
    document.execCommand("copy");
    area.remove();
  }
}

export default function Home() {
  const [sheetUrl, setSheetUrl] = useState(
    "https://docs.google.com/spreadsheets/d/1yrPv5garmGOtZA8M5JGuj45zLf6SSZiwvFF0vO_kGCs/edit?usp=sharing",
  );
  const [sheetTab, setSheetTab] = useState("");
  const [headers, setHeaders] = useState<string[]>(Object.keys(sampleRows[0] || {}));
  const [rows, setRows] = useState<RowMap[]>(sampleRows);
  const [postTemplate, setPostTemplate] = useState(defaultTemplate);
  const [hashtags, setHashtags] = useState("#bannha #batdongsan #thanhxuan");
  const [status, setStatus] = useState("Demo đang hiển thị 3 căn nhà mẫu. Bạn có thể đọc dữ liệu mới hoặc tải CSV.");
  const [generatedPosts, setGeneratedPosts] = useState<string[]>([]);
  const [pageTargets, setPageTargets] = useState("");
  const [groupLinks, setGroupLinks] = useState("");
  const [selectedGroup, setSelectedGroup] = useState("");
  const [publishStatus, setPublishStatus] = useState("Sẵn sàng đăng lên Page hoặc mở Group.");
  const [showCatalog, setShowCatalog] = useState(true);

  const previewRows = rows.slice(0, 5);

  const saveSettingsToServer = async () => {
    const pages = pageTargets
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line) => {
        const [id, ...tokenParts] = line.split("|").map((part) => part.trim());
        const token = tokenParts.join("|");
        return id && token ? { id, token } : null;
      })
      .filter(Boolean) as Array<{ id: string; token: string }>;

    const groups = groupLinks
      .split("\n")
      .map((line) => line.trim())
      .filter((line) => /^https?:\/\//.test(line));

    const response = await fetch("/api/settings", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ pages, groups }),
    });

    const payload = await response.json();
    if (!response.ok || payload.success === false) {
      throw new Error(payload.error || "Unable to save settings");
    }

    return payload;
  };

  useEffect(() => {
    let cancelled = false;

    const loadSettings = async () => {
      try {
        const response = await fetch("/api/settings");
        if (!response.ok) return;
        const payload = await response.json();
        if (cancelled) return;

        const pageRows = Array.isArray(payload.pages) ? payload.pages : [];
        const groupEntries = Array.isArray(payload.groups) ? payload.groups : [];

        setPageTargets(
          pageRows
            .map((page: { id?: string; token?: string }) => `${page.id ?? ""}|${page.token ?? ""}`)
            .filter((value: string) => value.includes("|"))
            .join("\n"),
        );
        setGroupLinks(groupEntries.join("\n"));
      } catch {
        // ignore the initial load failure and keep form values as blank
      }
    };

    loadSettings();
    return () => {
      cancelled = true;
    };
  }, []);

  const applyData = (table: string[][]) => {
    if (!table || table.length < 2) {
      setStatus("Sheet không có dữ liệu. Cần ít nhất 1 dòng tiêu đề và 1 dòng dữ liệu.",);
      return;
    }

    const nextHeaders = table[0].map((header) => String(header || "").trim());
    const nextRows = table.slice(1).map((row) => {
      const record: RowMap = {};
      nextHeaders.forEach((header, idx) => {
        record[header] = String(row[idx] || "").trim();
      });
      return record;
    });

    setHeaders(nextHeaders);
    setRows(nextRows);
    setStatus(`Đã đọc ${nextRows.length} dòng dữ liệu và ${nextHeaders.length} cột.`);
    if (!postTemplate.trim()) setPostTemplate(defaultTemplate);
  };

  const loadFromSheet = async () => {
    const id = extractSheetId(sheetUrl);
    if (!id) {
      setStatus("Link Google Sheet không hợp lệ. Hãy dán đúng đường dẫn sheet.");
      return;
    }

    const url = `https://docs.google.com/spreadsheets/d/${id}/gviz/tq?tqx=out:csv` + (sheetTab ? `&sheet=${encodeURIComponent(sheetTab)}` : "");
    setStatus("Đang đọc dữ liệu từ Google Sheet...");

    try {
      const res = await fetch(url);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const text = await res.text();
      if (text.trim().startsWith("<")) throw new Error("Sheet chưa được chia sẻ công khai");
      applyData(parseCSV(text));
    } catch (error) {
      setStatus(
        `Không đọc được dữ liệu. Kiểm tra quyền chia sẻ hoặc dùng CSV. ${error instanceof Error ? error.message : ""}`,
      );
    }
  };

  const handleCsvUpload = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      const csvText = String(reader.result || "");
      applyData(parseCSV(csvText));
    };
    reader.readAsText(file, "utf-8");
  };

  const generatePosts = () => {
    if (!rows.length) {
      setStatus("Chưa có dữ liệu. Hãy đọc Sheet trước khi tạo nội dung.");
      return;
    }

    const templates = getTemplates(postTemplate);
    if (!templates.length) {
      setStatus("Hãy nhập ít nhất một mẫu bài viết.");
      return;
    }

    const list: string[] = [];
    let lastTemplateIndex = -1;
    rows.forEach((row) => {
      const available = templates
        .map((_, index) => index)
        .filter((idx) => idx !== lastTemplateIndex);
      const nextIndex = available.length ? available[Math.floor(Math.random() * available.length)] : 0;
      const currentTemplate = templates[nextIndex];
      const text = fillTemplate(currentTemplate, row);
      const finalText = hashtags.trim() ? `${text}\n\n${hashtags.trim()}` : text;
      list.push(finalText);
      lastTemplateIndex = nextIndex;
    });

    setGeneratedPosts(list);
    setStatus(`Đã tạo ${list.length} bài viết theo dữ liệu hiện tại.`);
  };

  const copyAll = async () => {
    const source = generatedPosts.length ? generatedPosts : rows.map((row) => {
      const templateFromRow = getTemplates(postTemplate)[0] || defaultTemplate;
      const text = fillTemplate(templateFromRow, row);
      return hashtags.trim() ? `${text}\n\n${hashtags.trim()}` : text;
    });

    if (!source.length) {
      setStatus("Chưa có bài viết nào để sao chép.");
      return;
    }

    await copyText(source.join("\n\n----------\n\n"));
    setStatus("Đã sao chép toàn bộ nội dung.");
  };

  const publishToQueue = async () => {
    try {
      await saveSettingsToServer();
    } catch (error) {
      setPublishStatus(`Không lưu được cấu hình: ${error instanceof Error ? error.message : "unknown error"}`);
      return;
    }

    if (!generatedPosts.length) {
      setStatus("Chưa có bài nào được tạo. Hãy tạo nội dung trước khi đăng.");
      return;
    }

    const targets = pageTargets
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line) => {
        const [pageId, token] = line.split("|").map((part) => part.trim());
        return pageId && token ? { pageId, token } : null;
      })
      .filter(Boolean) as PublishTarget[];

    if (!targets.length) {
      setPublishStatus("Cần nhập ít nhất 1 Page ID và token theo định dạng: pageId|token");
      return;
    }

    setPublishStatus(`Đang đăng tới ${targets.length} Page...`);
    let success = 0;

    for (const target of targets) {
      for (const postText of generatedPosts) {
        try {
          const response = await fetch(`https://graph.facebook.com/v23.0/${encodeURIComponent(target.pageId)}/feed`, {
            method: "POST",
            headers: { "Content-Type": "application/x-www-form-urlencoded" },
            body: new URLSearchParams({ message: postText, access_token: target.token }),
          });

          const json = await response.json();
          if (!response.ok || json.error) {
            throw new Error(json.error?.message || `HTTP ${response.status}`);
          }
          success += 1;
        } catch (error) {
          setPublishStatus(
            `Đăng bị lỗi trên Page ${target.pageId}: ${error instanceof Error ? error.message : "Không rõ"}`,
          );
          break;
        }
      }
    }

    setPublishStatus(`Hoàn tất: ${success} bài đã đăng thành công.`);
  };

  const handleGroupPost = async (postText: string) => {
    if (!selectedGroup) {
      setPublishStatus("Vui lòng chọn ít nhất một link Group.");
      return;
    }

    await copyText(postText);
    window.open(selectedGroup, "_blank", "noopener,noreferrer");
    setPublishStatus("Đã sao chép bài và mở Group để bạn dán thủ công.");
  };

  return (
    <main className="shell">
      <div className="page-frame">
        <header className="hero-card">
          <div>
            <div className="badge">Real-estate growth engine</div>
            <h1>Estate Social Studio</h1>
            <p>
              Tạo bài đăng BĐS, chọn mẫu, chèn hình ảnh, publish nhanh lên nhiều Page/Group trong một dashboard chuyên nghiệp.
            </p>
          </div>
          <div className="hero-metrics">
            <div className="stat-box">
              <span>Đối tượng</span>
              <strong>Page + Group</strong>
            </div>
            <div className="stat-box">
              <span>Template</span>
              <strong>3 dạng mẫu</strong>
            </div>
            <div className="stat-box">
              <span>Quản lý</span>
              <strong><a href="/dashboard" style={{ color: "white", textDecoration: "underline" }}>Dashboard</a></strong>
            </div>
          </div>
        </header>

        <section className="gallery-grid">
          {galleryImages.map((image, index) => (
            <div key={image} className={`gallery-card ${index === 0 ? "feature" : ""}`}>
              <Image src={image} alt={`Bất động sản ${index + 1}`} width={1200} height={900} priority={index === 0} />
            </div>
          ))}
        </section>

        <div className="content-grid">
          <section className="panel left-panel">
            <div className="panel-header">
              <h2>1. Nguồn dữ liệu</h2>
              <button className="soft-btn" onClick={() => setShowCatalog((state) => !state)}>
                {showCatalog ? "Ẩn dữ liệu" : "Hiện dữ liệu"}
              </button>
            </div>

            <div className="field-grid">
              <label>
                <span>Link Google Sheet</span>
                <input value={sheetUrl} onChange={(e) => setSheetUrl(e.target.value)} placeholder="https://docs.google.com/spreadsheets/d/..." />
              </label>
              <label>
                <span>Tên tab</span>
                <input value={sheetTab} onChange={(e) => setSheetTab(e.target.value)} placeholder="Sheet1" />
              </label>
              <button className="primary-btn" onClick={loadFromSheet}>Đọc dữ liệu</button>
            </div>

            <label className="upload-wrap">
              <span>Hoặc tải CSV</span>
              <input type="file" accept=".csv,text/csv" onChange={handleCsvUpload} />
            </label>

            <div className={`status ${status.includes("Đã đọc") ? "success" : status.includes("Không") || status.includes("Chưa") ? "error" : "info"}`}>
              {status}
            </div>

            {showCatalog && (
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      {headers.map((header) => (
                        <th key={header}>{header}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {previewRows.map((row, rowIndex) => (
                      <tr key={`${rowIndex}-${Object.values(row).join("-")}`}>
                        {headers.map((header) => (
                          <td key={`${rowIndex}-${header}`}>{row[header] || ""}</td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <section className="panel right-panel">
            <div className="panel-header">
              <h2>2. Mẫu bài viết</h2>
              <div className="chip-row">
                {headers.map((header) => (
                  <button key={header} type="button" className="chip" onClick={() => {
                    const el = document.getElementById("template-editor") as HTMLTextAreaElement | null;
                    if (!el) return;
                    const start = el.selectionStart ?? 0;
                    const end = el.selectionEnd ?? 0;
                    el.value = `${el.value.slice(0, start)}{${header}}${el.value.slice(end)}`;
                    el.focus();
                    el.selectionStart = el.selectionEnd = start + header.length + 2;
                    setPostTemplate(el.value);
                  }}>{header}</button>
                ))}
              </div>
            </div>

            <label className="textarea-label">
              <span>Mẫu nội dung</span>
              <textarea id="template-editor" value={postTemplate} onChange={(e) => setPostTemplate(e.target.value)} />
            </label>

            <label>
              <span>Hashtag</span>
              <input value={hashtags} onChange={(e) => setHashtags(e.target.value)} placeholder="#bannha #batdongsan" />
            </label>

            <div className="action-row inline-actions">
              <button className="soft-btn" onClick={() => setPostTemplate(defaultTemplate)}>Mẫu mặc định</button>
              <button className="primary-btn" onClick={generatePosts}>Tạo bài</button>
              <button className="soft-btn" onClick={copyAll}>Copy tất cả</button>
            </div>
          </section>
        </div>

        <section className="panel publish-panel">
          <div className="panel-header">
            <h2>3. Đăng bài</h2>
          </div>
          <div className="publish-grid">
            <label>
              <span>Danh sách Page (mỗi dòng: pageId|token)</span>
              <textarea value={pageTargets} onChange={(e) => setPageTargets(e.target.value)} />
            </label>
            <label>
              <span>Link Group (mỗi dòng 1 link)</span>
              <textarea value={groupLinks} onChange={(e) => setGroupLinks(e.target.value)} />
            </label>
          </div>

          <div className="field-row">
            <label className="select-wrap">
              <span>Group đang chọn</span>
              <select value={selectedGroup} onChange={(e) => setSelectedGroup(e.target.value)}>
                <option value="">-- Chọn Group --</option>
                {groupLinks
                  .split("\n")
                  .map((line) => line.trim())
                  .filter((line) => line.startsWith("http"))
                  .map((line) => (
                    <option key={line} value={line}>{line}</option>
                  ))}
              </select>
            </label>
            <div className="action-row inline-actions">
              <button className="soft-btn" onClick={async () => {
                try {
                  await saveSettingsToServer();
                  setPublishStatus("Đã lưu thông tin Page/Group lên server.");
                } catch (error) {
                  setPublishStatus(`Lỗi lưu cấu hình: ${error instanceof Error ? error.message : "unknown error"}`);
                }
              }}>Lưu cấu hình</button>
              <button className="primary-btn" onClick={publishToQueue}>Đăng tới Page</button>
            </div>
          </div>

          <div className={`status ${publishStatus.includes("lỗi") || publishStatus.includes("Cần") ? "error" : publishStatus.includes("Hoàn tất") || publishStatus.includes("Đã") ? "success" : "info"}`}>
            {publishStatus}
          </div>
        </section>

        <section className="panel output-panel">
          <div className="panel-header">
            <h2>4. Bài viết đã tạo</h2>
            <span className="count-badge">{generatedPosts.length} bài</span>
          </div>

          {generatedPosts.length ? (
            <div className="post-list">
              {generatedPosts.map((post, idx) => (
                <article key={`${post.slice(0, 24)}-${idx}`} className="post-card">
                  <div className="post-topline">
                    <span>Bài {idx + 1}</span>
                    <span>{post.length} ký tự</span>
                  </div>
                  <pre>{post}</pre>
                  <div className="action-row">
                    <button
                      className="soft-btn"
                      onClick={async () => {
                        await copyText(post);
                        setPublishStatus("Đã sao chép bài này.");
                      }}
                    >
                      Copy
                    </button>
                    <button className="soft-btn" onClick={() => handleGroupPost(post)}>
                      Copy + mở Group
                    </button>
                    <button className="primary-btn" onClick={() => publishToQueue()}>
                      Đăng lại
                    </button>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="empty-state">
              <p>Chưa có bài nào được sinh ra. Hãy nhập dữ liệu và nhấn “Tạo bài”.</p>
            </div>
          )}
        </section>

        {rows.length > 0 && (
          <section className="panel property-panel">
            <div className="panel-header">
              <h2>5. Sản phẩm nổi bật</h2>
              <span className="count-badge">{rows.length} listing</span>
            </div>
            <div className="property-grid">
              {rows.slice(0, 3).map((row, idx) => (
                <article key={`${row["Tên đường"] || "property"}-${idx}`} className="property-card">
                  <Image
                    src={row["Ảnh"] || galleryImages[idx % galleryImages.length]}
                    alt={row["Tên đường"] || "Property"}
                    width={1200}
                    height={900}
                  />
                  <div className="property-body">
                    <div className="property-head">
                      <span>{row.Quận || "Quận"}</span>
                      <strong>{row.Giá ? `${row.Giá} tỷ` : "Liên hệ"}</strong>
                    </div>
                    <h3>{row["Tên đường"] || "Tên đường"}</h3>
                    <p>{row["Diện tích"] || "0"}m² • {row.Tầng || "0"} tầng • Mặt tiền {row["Mặt tiền"] || "0"}m</p>
                  </div>
                </article>
              ))}
            </div>
          </section>
        )}
      </div>
    </main>
  );
}
