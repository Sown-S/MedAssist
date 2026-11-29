// Đi đúng chuỗi từ lá lên tới CA dự án; chỉ hỏi "chuỗi có CA dự án không" thì CA tự ký chèn vào vẫn qua.
import { X509Certificate } from 'crypto'

const valid = (c, now) => new Date(c.validFrom).getTime() <= now && now <= new Date(c.validTo).getTime()
const signedBy = (c, issuer) => c.checkIssued(issuer) && c.verify(issuer.publicKey)

export function verifyAgainstCAs(req, cas, now = Date.now()) {
  if (!req?.certificate || !cas?.length) return false
  const chain = []
  for (let c = req.certificate; c && chain.length < 8; c = c.issuerCert) chain.push(new X509Certificate(c.data))
  const leaf = chain[0]
  if (!valid(leaf, now) || !(leaf.checkHost(req.hostname) || leaf.checkIP(req.hostname))) return false
  for (let i = 0; i < chain.length; i++) {
    const cur = chain[i]
    if (cas.some((ca) => valid(ca, now) && signedBy(cur, ca))) return true
    const up = chain[i + 1]
    if (!up || !up.ca || !valid(up, now) || !signedBy(cur, up)) return false
  }
  return false
}
