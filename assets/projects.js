// ─────────────────────────────────────────────
// 작업 데이터: 작업을 추가·수정할 때는 이 파일만 고치면 됩니다.
//
// id        : 주소에 쓰이는 영문 이름 (project.html#이값)
// title     : 작업 이름
// type      : 작업 종류 (EI, BI, Logo 등)
// categories: 아래 CATEGORIES 중에서 하나 이상
// year      : 연도 (YYYY). 모르면 null → "YYYY"로 표시됩니다.
// client    : 클라이언트 이름. 개인 작업은 "Personal Work"
// cover     : 대표 이미지 경로 (없으면 회색 자리표시자)
// images    : 상세 페이지 이미지 경로 목록
// summary   : 상세 페이지 설명
// ─────────────────────────────────────────────

const CATEGORIES = [
  "Brand/Event Identity",
  "Web Production",
  "Creative Coding",
  "3D/VR",
  "Editorial",
];

const PERSONAL = "Personal Work";

const PROJECTS = [
  {
    id: "atc-2023",
    title: "2023 ATC",
    type: "Event Identity",
    categories: ["Brand/Event Identity"],
    year: 2023,
    client: "Client Name",
    cover: null,
    images: [],
    summary: "작업 설명이 들어갈 자리입니다. 프로젝트의 배경, 목표, 디자인 접근 방식을 2–4문장으로 적어주세요.",
  },
  {
    id: "fote",
    title: "FoTé",
    type: "Brand Identity",
    categories: ["Brand/Event Identity"],
    year: null,
    client: "Client Name",
    cover: null,
    images: [],
    summary: "작업 설명이 들어갈 자리입니다.",
  },
  {
    id: "everseason",
    title: "EverSeason",
    type: "Brand Identity",
    categories: ["Brand/Event Identity"],
    year: null,
    client: "Client Name",
    cover: null,
    images: [],
    summary: "작업 설명이 들어갈 자리입니다.",
  },
  {
    id: "roesen",
    title: "Roesen",
    type: "Logo",
    categories: ["Brand/Event Identity"],
    year: null,
    client: "Client Name",
    cover: null,
    images: [],
    summary: "작업 설명이 들어갈 자리입니다.",
  },
  {
    id: "arka",
    title: "ARKA",
    type: "Logo",
    categories: ["Brand/Event Identity"],
    year: null,
    client: "Client Name",
    cover: null,
    images: [],
    summary: "작업 설명이 들어갈 자리입니다.",
  },
  {
    id: "atel-kaai",
    title: "ATEL KAAI",
    type: "Logo, Web",
    categories: ["Brand/Event Identity", "Web Production"],
    year: null,
    client: "Client Name",
    cover: null,
    images: [],
    summary: "작업 설명이 들어갈 자리입니다.",
  },
  {
    id: "type-escapes",
    title: "Type Escapes",
    type: "Experiment",
    categories: ["Creative Coding"],
    year: null,
    client: PERSONAL,
    cover: null,
    images: [],
    summary: "작업 설명이 들어갈 자리입니다.",
  },
  {
    id: "creative-coding",
    title: "Creative Coding",
    type: "Experiment",
    categories: ["Creative Coding"],
    year: null,
    client: PERSONAL,
    cover: null,
    images: [],
    summary: "작업 설명이 들어갈 자리입니다.",
  },
  {
    id: "pride-for-what",
    title: "Pride for What [ ]",
    type: "Interview Editorial",
    categories: ["Editorial"],
    year: null,
    client: PERSONAL,
    cover: null,
    images: [],
    summary: "작업 설명이 들어갈 자리입니다.",
  },
];
