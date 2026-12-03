import { Search } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Button } from '../ui/button'
import { Input } from '../ui/input'
import { Label } from '../ui/label'
import {
  CERTIFICATE_CODE_PATTERN,
  CERTIFICATE_CODE_PLACEHOLDER,
  normalizeCertificateCode,
} from '../../constants/certificate-verification'

interface CertificateCodeFormProps {
  onSubmit: (code: string) => void
}

export function CertificateCodeForm({ onSubmit }: CertificateCodeFormProps) {
  const [value, setValue] = useState('')
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault()
    const code = normalizeCertificateCode(value)
    if (!CERTIFICATE_CODE_PATTERN.test(code)) {
      setError(`Enter the full code printed under the QR, e.g. ${CERTIFICATE_CODE_PLACEHOLDER}.`)
      return
    }
    setError(null)
    onSubmit(code)
  }

  return (
    <form onSubmit={handleSubmit} noValidate>
      <Label htmlFor="certificate-code" className="text-[13px]">
        Or type the verification code
      </Label>
      <div className="mt-1.5 flex gap-2">
        <Input
          id="certificate-code"
          value={value}
          onChange={(event) => setValue(event.target.value)}
          placeholder={CERTIFICATE_CODE_PLACEHOLDER}
          autoComplete="off"
          spellCheck={false}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? 'certificate-code-error' : undefined}
          className="font-mono uppercase"
        />
        <Button type="submit">
          <Search aria-hidden />
          Verify
        </Button>
      </div>
      {error && (
        <p id="certificate-code-error" className="mt-1.5 text-[12px] text-red-700">
          {error}
        </p>
      )}
    </form>
  )
}
