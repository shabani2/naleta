import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  reactStrictMode: true,
  poweredByHeader: false,
  // Attendre la visibilité éditoriale avant d'envoyer le statut HTTP.
  htmlLimitedBots: /.*/,
  images: {
    // Les médias privés/révocables ne passent pas par l'optimiseur Next :
    // ils sont servis redimensionnés par la route /api/media/[id].
    // Seules les images statiques approuvées de /public sont optimisées.
    formats: ["image/avif", "image/webp"],
  },
  async headers() {
    return [
      {
        // Embeds vidéo limités aux providers autorisés (YouTube, Vimeo).
        // Seules les directives frames sont restreintes : aucun impact sur
        // les scripts Next (pas de script-src ajouté).
        source: "/:path*",
        headers: [
          ...(process.env["APP_ENV"] === "staging" ? [{ key: "X-Robots-Tag", value: "noindex, nofollow, noarchive" }] : []),
          {
            key: "Content-Security-Policy",
            value:
              "frame-src 'self' https://www.youtube-nocookie.com https://player.vimeo.com; frame-ancestors 'self'",
          },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Content-Type-Options", value: "nosniff" },
        ],
      },
    ];
  },
};

export default nextConfig;
