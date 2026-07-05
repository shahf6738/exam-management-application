import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  Bell,
  BookOpen,
  ChevronDown,
  Edit3,
  FileQuestion,
  LayoutDashboard,
  LogOut,
  Menu,
  X,
} from "lucide-react";
import { api } from "../api";
import logo from "../../assets/preproute_logo.svg";
import dashboardIcon from "../../assets/dash_icon.svg";
import createTestIcon from "../../assets/create_test_icon.svg";
import testTrackIcon from "../../assets/test_track_icon.svg";

const cx = (...items: Array<string | false | undefined>) =>
  items.filter(Boolean).join(" ");

export function Brand({ compact = false }: { compact?: boolean }) {
  return (
    <div className="brand">
      {!compact ? (
        <span>
          <img src={logo} alt="Preproute logo" />
        </span>
      ) : (
        <span className="brand-mark">P</span>
      )}
    </div>
  );
}

function Avatar() {
  return <div className="avatar">AW</div>;
}

export function AppShell({
  children,
  questionMode = false,
}: {
  children: React.ReactNode;
  questionMode?: boolean;
}) {
  const navigate = useNavigate();
  const location = useLocation();
  const [open, setOpen] = useState(false);

  const pathname = location.pathname;
  const isDashboard = pathname === "/dashboard";
  const isTestCreation = pathname.startsWith("/tests");

  return (
    <div className={cx("shell", questionMode && "shell-question")}>
      <aside
        className={cx(
          "sidebar",
          questionMode && "sidebar-collapsed",
          open && "open",
        )}
      >
        <div className="side-brand">
          <Brand compact={questionMode} />

          <button className="mobile-close" onClick={() => setOpen(false)}>
            <X />
          </button>
        </div>

        <nav>
          <button
            className={isDashboard ? "active" : ""}
            onClick={() => navigate("/dashboard")}
          >
            <img src={dashboardIcon} alt="" />
            {!questionMode && <span>Dashboard</span>}
          </button>

          <button
            className={isTestCreation ? "active" : ""}
            onClick={() => navigate("/tests/new")}
          >
            <img src={createTestIcon} alt="" />
            {!questionMode && <span>Test Creation</span>}
          </button>

          <button
            disabled
            title="Not available in the current assignment flow"
            onClick={() => navigate("/dashboard")}
          >
            <img src={testTrackIcon} alt="" />
            {!questionMode && <span>Test Tracking</span>}
          </button>
        </nav>

        {/* {!questionMode && (
          <div className="question-side-note">
            <BookOpen />
            <div>
              <strong>Question creation</strong>
              <span>Build, review and publish</span>
            </div>
          </div>
        )} */}

        <button
          className="logout"
          onClick={() => {
            api.logout();
            navigate("/login");
          }}
        >
          <LogOut />
          {!questionMode && <span>Log out</span>}
        </button>
      </aside>
      <div className="page-column">
        <header className="topbar">
          <button className="menu-button" onClick={() => setOpen(true)}>
            <Menu />
          </button>

          <div className="topbar-spacer" />

          <button className="icon-button">
            <Bell />
          </button>

          <Avatar />

          <div className="profile">
            <strong>Alex Wando</strong>
            <span>Admin</span>
          </div>

          <ChevronDown size={17} />
        </header>

        <main>{children}</main>
      </div>
    </div>
  );
}
