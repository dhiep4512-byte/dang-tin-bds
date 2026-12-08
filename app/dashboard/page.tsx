"use client";

import { useEffect, useMemo, useState } from "react";

type PageEntry = {
  id: string;
  name?: string;
  token: string;
};

type GroupEntry = {
  url: string;
  name?: string;
};

type UserProfile = {
  id: string;
  name: string;
};

const demoUsers: UserProfile[] = [
  { id: "user-1", name: "Nguyễn Văn A" },
  { id: "user-2", name: "Trần Thị B" },
  { id: "user-3", name: "Lê Minh C" },
];

export default function DashboardPage() {
  const [selectedUserId, setSelectedUserId] = useState(demoUsers[0].id);
  const [pages, setPages] = useState<PageEntry[]>([]);
  const [groups, setGroups] = useState<GroupEntry[]>([]);
  const [pageForm, setPageForm] = useState({ id: "", name: "", token: "" });
  const [groupForm, setGroupForm] = useState({ url: "", name: "" });
  const [message, setMessage] = useState("Đang tải dữ liệu...");

  const currentUser = useMemo(
    () => demoUsers.find((user) => user.id === selectedUserId) ?? demoUsers[0],
    [selectedUserId],
  );

  useEffect(() => {
    const loadUserData = async () => {
      try {
        const response = await fetch(`/api/users/${selectedUserId}/settings`);
        if (!response.ok) throw new Error("Fetch failed");
        const payload = await response.json();
        setPages(payload.pages ?? []);
        setGroups(payload.groups ?? []);
        setMessage(`Đã tải dữ liệu cho ${currentUser.name}.`);
      } catch {
        setPages([]);
        setGroups([]);
        setMessage(`Không có dữ liệu cho ${currentUser.name}.`);
      }
    };

    loadUserData();
  }, [selectedUserId, currentUser.name]);

  const saveChanges = async () => {
    try {
      const response = await fetch(`/api/users/${selectedUserId}/settings`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pages, groups }),
      });

      if (!response.ok) throw new Error("Save failed");
      setMessage(`Đã lưu dữ liệu cho ${currentUser.name}.`);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Lỗi không xác định");
    }
  };

  const addPage = () => {
    if (!pageForm.id || !pageForm.token) {
      setMessage("Vui lòng nhập Page ID và Page Token.");
      return;
    }

    setPages((prev) => [
      ...prev.filter((p) => p.id !== pageForm.id),
      {
        id: pageForm.id.trim(),
        name: pageForm.name.trim() || undefined,
        token: pageForm.token.trim(),
      },
    ]);

    setPageForm({ id: "", name: "", token: "" });
    setMessage(`Đã thêm Page ${pageForm.id} cho ${currentUser.name}.`);
  };

  const removePage = (id: string) => {
    setPages((prev) => prev.filter((page) => page.id !== id));
  };

  const addGroup = () => {
    if (!groupForm.url || !/^https?:\/\//.test(groupForm.url)) {
      setMessage("Link Group không hợp lệ.");
      return;
    }

    setGroups((prev) => [
      ...prev.filter((group) => group.url !== groupForm.url),
      {
        url: groupForm.url.trim(),
        name: groupForm.name.trim() || undefined,
      },
    ]);

    setGroupForm({ url: "", name: "" });
    setMessage(`Đã thêm Group ${groupForm.url} cho ${currentUser.name}.`);
  };

  const removeGroup = (url: string) => {
    setGroups((prev) => prev.filter((group) => group.url !== url));
  };

  return (
    <main className="dashboard-shell">
      <div className="dashboard-wrap">
        <aside className="sidebar-panel">
          <div className="brand-box">
            <div className="logo">E</div>
            <div>
              <div className="eyebrow">Admin</div>
              <h1>Estate Social</h1>
            </div>
          </div>

          <div className="nav-label">Người dùng</div>
          <div className="user-list">
            {demoUsers.map((user) => (
              <button
                key={user.id}
                className={`user-pill ${user.id === selectedUserId ? "active" : ""}`}
                onClick={() => setSelectedUserId(user.id)}
              >
                {user.name}
              </button>
            ))}
          </div>
        </aside>

        <section className="main-panel">
          <header className="topbar">
            <div>
              <div className="eyebrow">Quản lý tài khoản</div>
              <h2>{currentUser.name}</h2>
            </div>
            <button className="primary-btn" onClick={saveChanges}>Lưu thay đổi</button>
          </header>

          <div className="status-banner">{message}</div>

          <div className="grid-two">
            <div className="card">
              <div className="card-head">
                <h3>Page đã lưu</h3>
                <span>{pages.length}</span>
              </div>

              <div className="field-grid">
                <label>
                  <span>Page ID</span>
                  <input value={pageForm.id} onChange={(e) => setPageForm((prev) => ({ ...prev, id: e.target.value }))} placeholder="1234567890" />
                </label>
                <label>
                  <span>Tên Page</span>
                  <input value={pageForm.name} onChange={(e) => setPageForm((prev) => ({ ...prev, name: e.target.value }))} placeholder="Bất động sản A" />
                </label>
                <label>
                  <span>Page Token</span>
                  <textarea value={pageForm.token} onChange={(e) => setPageForm((prev) => ({ ...prev, token: e.target.value }))} placeholder="EAAG..." />
                </label>
              </div>

              <button className="soft-btn full" onClick={addPage}>Thêm Page</button>

              <div className="list-stack">
                {pages.length ? (
                  pages.map((page) => (
                    <div key={page.id} className="list-item">
                      <div>
                        <strong>{page.name || page.id}</strong>
                        <small>{page.id}</small>
                      </div>
                      <button className="danger-btn" onClick={() => removePage(page.id)}>Xóa</button>
                    </div>
                  ))
                ) : (
                  <div className="empty-box">Chưa có Page nào.</div>
                )}
              </div>
            </div>

            <div className="card">
              <div className="card-head">
                <h3>Group đã lưu</h3>
                <span>{groups.length}</span>
              </div>

              <div className="field-grid">
                <label>
                  <span>Link Group</span>
                  <input value={groupForm.url} onChange={(e) => setGroupForm((prev) => ({ ...prev, url: e.target.value }))} placeholder="https://www.facebook.com/groups/..." />
                </label>
                <label>
                  <span>Tên Group</span>
                  <input value={groupForm.name} onChange={(e) => setGroupForm((prev) => ({ ...prev, name: e.target.value }))} placeholder="Nhà đất Hà Nội" />
                </label>
              </div>

              <button className="soft-btn full" onClick={addGroup}>Thêm Group</button>

              <div className="list-stack">
                {groups.length ? (
                  groups.map((group) => (
                    <div key={group.url} className="list-item">
                      <div>
                        <strong>{group.name || group.url}</strong>
                        <small>{group.url}</small>
                      </div>
                      <button className="danger-btn" onClick={() => removeGroup(group.url)}>Xóa</button>
                    </div>
                  ))
                ) : (
                  <div className="empty-box">Chưa có Group nào.</div>
                )}
              </div>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
