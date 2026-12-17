# DaniilHB

Single GitHub Pages page showing a certificate (with its QR).

1. Put the image here as `certificate.png`.
2. Push to GitHub, then Settings -> Pages -> Source: GitHub Actions (the workflow in `.github/workflows/pages.yml` deploys on every push to `main`).
3. Make a QR code of `https://<user>.github.io/<repo>/` and print that on the mug.

The mug QR only holds the page URL, so the printer never sees the certificate QR. To change the certificate later, replace `certificate.png`; the mug QR stays valid.
