export type Turn = {
  role: "user" | "ai";
  content: string;
  meta?: {
    imgUrl?: string;
    rawHtml?: string;
  };
};


