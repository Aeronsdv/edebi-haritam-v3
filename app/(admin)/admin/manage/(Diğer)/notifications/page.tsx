'use client'

import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { useState } from 'react'
import { useToast } from '@/components/ui/use-toast'

export default function AdminNotificationsPage() {
  const [title, setTitle] = useState('')
  const [message, setMessage] = useState('')
  const [url, setUrl] = useState('')
  const [loading, setLoading] = useState(false)
  const { toast } = useToast()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)

    try {
      const response = await fetch('/api/admin/notifications', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          title,
          message,
          url: url || undefined, // Boş string yerine undefined gönder
        }),
      })

      if (!response.ok) {
        throw new Error('Failed to send notification')
      }

      toast({
        title: 'Başarılı',
        description: 'Bildirim başarıyla gönderildi.',
      })

      // Reset form
      setTitle('')
      setMessage('')
      setUrl('')
    } catch (error) {
      toast({
        title: 'Hata',
        description: 'Bildirim gönderilirken bir hata oluştu.',
        variant: 'destructive',
      })
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="container mx-auto py-8">
      <Card className="max-w-2xl mx-auto p-6">
        <h1 className="text-2xl font-bold mb-6">Toplu Bildirim Gönder</h1>
        
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="space-y-2">
            <Label htmlFor="title">Bildirim Başlığı</Label>
            <Input
              id="title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Örn: Yeni Özellik!"
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="message">Bildirim Mesajı</Label>
            <Textarea
              id="message"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Mesajınızı buraya yazın..."
              required
              className="h-32"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="url">Link (İsteğe Bağlı)</Label>
            <Input
              id="url"
              type="url"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://example.com/sayfa"
            />
            <p className="text-sm text-muted-foreground">
              Kullanıcılar bildirimine tıkladığında yönlendirilecek link
            </p>
          </div>

          <Button
            type="submit"
            className="w-full"
            disabled={loading}
          >
            {loading ? 'Gönderiliyor...' : 'Bildirimi Gönder'}
          </Button>
        </form>
      </Card>
    </div>
  )
}
