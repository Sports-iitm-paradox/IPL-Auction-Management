'use client';

import Link from 'next/link';
import { ArrowUpRight, Mail, ShieldCheck, Gavel, Users, Database, Radio, BookOpen, Building2, ExternalLink } from 'lucide-react';

const capabilities=[
 {icon:Users,title:'Official catalogues',text:'Structured player catalogue and the dedicated head-coach pool, including Set 43 and coach valuation metadata.'},
 {icon:Gavel,title:'Auction presentation',text:'Lot reveals, reserve values, bid progression, hammer calls and sale-state presentation for the supervised auction floor.'},
 {icon:Radio,title:'Live event visibility',text:'Public-facing presentation routes allow viewers to follow the currently called lot and its confirmed auction state.'},
 {icon:Database,title:'Operational records',text:'Franchise views and session records help the authorised event team maintain a consistent operational picture.'}
];
export default function AboutPage(){
 return <div className="about-page">
  <section className="about-hero">
   <div className="about-hero-mark"><img src="/brand/margazhi27-wordmark-white.webp" alt="Paradox in Margazhi’27 official wordmark"/></div>
   <div className="about-hero-copy"><span className="ops-eyebrow">OFFICIAL EVENT PLATFORM</span><h1>IPL Auction<br/><em>Showdown</em></h1><p>A purpose-built auction and presentation portal for Paradox in Margazhi’27 — bringing the player pool, coach valuations, live lots and franchise information into one coherent experience.</p><div className="about-chips"><span>PARADOX IN MARGAZHI’27</span><i/><span>SPORTS DEPARTMENT</span><i/><span>2027 EDITION</span></div></div>
   <div className="about-hero-number" aria-hidden="true">27</div>
  </section>
  <section className="about-section">
   <div className="about-section-heading"><span>01 / PLATFORM</span><h2>Built around the auction.</h2><p>Designed to support the event workflow while keeping public information accessible and staff controls restricted.</p></div>
   <div className="about-capabilities">{capabilities.map((c,i)=><article key={c.title}><div className="about-cap-icon"><c.icon size={20}/></div><span className="about-card-index">0{i+1}</span><h3>{c.title}</h3><p>{c.text}</p></article>)}</div>
  </section>
  <section className="about-governance">
   <div className="about-governance-main"><span>02 / ORGANISATION</span><div className="about-org-lockup"><div className="about-org-icon"><Building2 size={25}/></div><div><h2>Paradox Sports Department</h2><p>Indian Institute of Technology Madras</p></div></div><p className="about-governance-copy">The event is administered by its Organising Committee in coordination with the Paradox Sports Department. Event eligibility, auction procedure, scoring, verification and disciplinary matters are governed by the published official rulebook and formal OC communications.</p><Link href="/rulebook" className="about-inline-link">Read the official rules <ArrowUpRight size={16}/></Link></div>
   <div className="about-governance-side"><div><ShieldCheck size={18}/><b>Access model</b><p>Catalogue browsing, published presentations and event information are public. Auction control and catalogue mutation require the designated staff account.</p></div><div><BookOpen size={18}/><b>Authoritative documentation</b><p>The event PDF rulebook supersedes this site’s short-form summaries if a discrepancy is identified.</p></div></div>
  </section>
  <section className="about-contact">
   <div><span>03 / CONTACT</span><h2>Official channel.</h2><p>For departmental escalation, technical enquiries or complaints involving an Organising Committee member, contact the Paradox Sports Department.</p></div>
   <a href="mailto:sports@iitmparadox.org" className="about-email"><span><Mail size={18}/><small>PARADOX SPORTS DEPARTMENT</small><b>SPORTS@IITMPARADOX.ORG</b></span><ExternalLink size={18}/></a>
  </section>
  <footer className="about-bottom"><img src="/brand/margazhi27-wordmark-white.webp" alt="Paradox in Margazhi’27"/><p>IPL Auction Showdown · Official event portal</p><span>© Paradox in Margazhi’27</span></footer>
 </div>
}
