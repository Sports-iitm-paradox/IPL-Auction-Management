 "use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, ChevronDown, Upload, Users, PlusCircle, ShieldCheck, LogOut, BookOpen, Trophy, ContactRound } from "lucide-react";
import { Button } from "./ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import { useUser } from "@/firebase";
import { isAuctionStaff } from "@/lib/access";
import { getAuth, signOut } from "firebase/auth";
import { Sheet, SheetContent, SheetTrigger } from "./ui/sheet";
import { useState } from "react";

type NavItem = {
  href: string;
  label: string;
  icon: typeof Trophy;
};

export default function Header() {
  const { user, isUserLoading } = useUser();
  const isStaff = isAuctionStaff(user);
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);

  const nav: NavItem[] = [
    { href: "/players", label: "Players", icon: Users },
    { href: "/coaches", label: "Coaches", icon: ContactRound },
    { href: "/squads", label: "Franchises", icon: Trophy },
    { href: "/rulebook", label: "Rules", icon: BookOpen },
    { href: "/credits", label: "About", icon: ShieldCheck },
  ];
  const admin: NavItem[] = [
    { href: "/players", label: "Player registry", icon: Users },
    { href: "/coaches", label: "Coach catalogue", icon: ContactRound },
    { href: "/sets/create", label: "Create round", icon: PlusCircle },
    { href: "/import", label: "Import data", icon: Upload },
  ];

  const renderLinks = (mobile = false) => (
    <>
      {nav.map((item) => {
        const Icon = item.icon;
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={close}
            className={`nav-link ${pathname === item.href ? "nav-link-active" : ""}`}
          >
            {mobile && <Icon size={16} aria-hidden="true" />}
            {item.label}
          </Link>
        );
      })}
      {user && (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button type="button" className="nav-link nav-admin">
              Workspace <ChevronDown size={14} aria-hidden="true" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="nav-menu">
            {admin.map((item) => {
              const Icon = item.icon;
              return (
                <DropdownMenuItem key={item.href} asChild>
                  <Link href={item.href} onClick={close}>
                    <Icon size={16} aria-hidden="true" />
                    {item.label}
                  </Link>
                </DropdownMenuItem>
              );
            })}
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onClick={() => {
                void signOut(getAuth());
                close();
              }}
            >
              <LogOut size={16} aria-hidden="true" />
              Sign out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      )}
      {!isStaff && !isUserLoading && (
        <Link href="/login" onClick={close} className="nav-login">
          Staff sign in <span aria-hidden="true">↗</span>
        </Link>
      )}
    </>
  );

  return (
    <header className="site-header">
      <div className="header-inner">
        <Link href="/" className="brand-lockup" aria-label="Margazhi 27 home">
          <img src="/brand/margazhi27-wordmark-white.webp" alt="Paradox in Margazhi’27" />
          <span className="brand-divider" />
          <span className="brand-caption">IPL<br />AUCTION</span>
        </Link>
        <nav className="desktop-nav" aria-label="Primary navigation">
          {renderLinks()}
        </nav>
        <div className="header-right">
          <span className="edition-pill"><i aria-hidden="true" /> 2027 EDITION</span>
          <div className="mobile-nav">
            <Sheet open={open} onOpenChange={setOpen}>
              <SheetTrigger asChild>
                <Button variant="ghost" size="icon" className="menu-trigger" aria-label="Open navigation">
                  <Menu />
                </Button>
              </SheetTrigger>
              <SheetContent side="right" className="mobile-sheet">
                <div className="mobile-sheet-brand">MARGAZHI<span>’27</span></div>
                <nav className="mobile-sheet-nav" aria-label="Mobile navigation">
                  {renderLinks(true)}
                </nav>
                <p className="mobile-sheet-foot">IPL AUCTION SHOWDOWN · PARADOX</p>
              </SheetContent>
            </Sheet>
          </div>
        </div>
      </div>
    </header>
  );
}
