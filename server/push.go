package main

import (
	"io"
	"log/slog"
	"os"
	"strings"
	"time"

	webpush "github.com/SherClockHolmes/webpush-go"
	"github.com/pocketbase/pocketbase/core"
)

func pushEnabled() bool {
	return os.Getenv("VAPID_PUBLIC_KEY") != "" && os.Getenv("VAPID_PRIVATE_KEY") != ""
}

func webpushGenerate() (string, string, error) {
	return webpush.GenerateVAPIDKeys()
}

// notifyUser manda un push a todos los dispositivos de una persona, en segundo plano.
// Borra las suscripciones que el navegador ya dio de baja (404/410).
func notifyUser(app core.App, userId string, payload string) {
	if !pushEnabled() || userId == "" {
		return
	}
	subs, err := app.FindRecordsByFilter("push_subscriptions", "user = {:u}", "", 20, 0, map[string]any{"u": userId})
	if err != nil || len(subs) == 0 {
		return
	}
	subject := os.Getenv("VAPID_SUBJECT")
	if subject == "" {
		subject = "mailto:admin@example.com"
	}
	for _, rec := range subs {
		sub := &webpush.Subscription{
			Endpoint: rec.GetString("endpoint"),
			Keys:     webpush.Keys{P256dh: rec.GetString("p256dh"), Auth: rec.GetString("auth")},
		}
		id := rec.Id
		go func() {
			resp, err := webpush.SendNotification([]byte(payload), sub, &webpush.Options{
				Subscriber:      strings.TrimPrefix(subject, "mailto:"),
				VAPIDPublicKey:  os.Getenv("VAPID_PUBLIC_KEY"),
				VAPIDPrivateKey: os.Getenv("VAPID_PRIVATE_KEY"),
				TTL:             60 * 60 * 24,
				Urgency:         webpush.UrgencyHigh,
				VapidExpiration: time.Now().Add(12 * time.Hour),
			})
			if err != nil {
				app.Logger().Warn("push no enviado", slog.String("error", err.Error()))
				return
			}
			defer resp.Body.Close()
			io.Copy(io.Discard, resp.Body)
			if resp.StatusCode == 404 || resp.StatusCode == 410 {
				if r, err := app.FindRecordById("push_subscriptions", id); err == nil {
					app.Delete(r)
				}
			} else if resp.StatusCode >= 400 {
				app.Logger().Warn("push rechazado", slog.Int("status", resp.StatusCode))
			}
		}()
	}
}
