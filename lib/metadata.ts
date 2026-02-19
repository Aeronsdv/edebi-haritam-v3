import type { Metadata } from "next";

const SITE_NAME = "Edebî Haritam";
const SITE_URL = "https://edebiharitam.com";
const DEFAULT_DESCRIPTION =
  "İstanbul'un büyülü dokusundan ilham alarak literatüre imza atmış sanatçılarımızın bulunduğu en keyifli ortam Edebi Haritam.";

interface CreateMetadataOptions {
  title?: string;
  description?: string;
  path?: string;
  image?: string;
  noIndex?: boolean;
}

export function createMetadata({
  title,
  description = DEFAULT_DESCRIPTION,
  path = "/",
  image,
  noIndex = false,
}: CreateMetadataOptions = {}): Metadata {
  const fullTitle = title ? `${title} | ${SITE_NAME}` : `${SITE_NAME} - İstanbul Edebiyatçılar Haritası`;

  return {
    title: fullTitle,
    description,
    openGraph: {
      title: fullTitle,
      description,
      url: `${SITE_URL}${path}`,
      siteName: SITE_NAME,
      locale: "tr_TR",
      type: "website",
      ...(image && { images: [image] }),
    },
    twitter: {
      card: "summary_large_image",
      title: fullTitle,
      description,
    },
    alternates: {
      canonical: path,
    },
    ...(noIndex && {
      robots: {
        index: false,
        follow: false,
      },
    }),
  };
}
