"""
Account emails: their content and their delivery.

Content: every sentence is here, marked for translation (gettext), so the emails can later
be localised with the interface (English now; Greek and Slovak planned) without touching
the logic. No i18n is set up yet: the marks simply return English. Each email is a small
structure (subject, heading, paragraphs, one action) rendered both as plain text and as a
minimal HTML alternative. No marketing, and no personal data beyond what the person needs:
no name, no email address repeated, only the link.

Delivery: Django's email backend, chosen by settings (console, file or SMTP; see
backend/README.md). Sent off the request (a background thread), so a request that sends an
email takes as long as one that does not (password reset never reveals whether an account
exists), and a mail server problem never fails the request; failures are logged.
"""

import logging
import threading
from dataclasses import dataclass

from django.conf import settings
from django.core.mail import EmailMultiAlternatives
from django.utils.html import escape
from django.utils.translation import gettext as _

from accounts.models import User
from accounts.tokens import email_verification_tokens, password_reset_tokens, uid_of

logger = logging.getLogger(__name__)


@dataclass(frozen=True)
class EmailContent:
    subject: str
    heading: str
    paragraphs: list[str]
    action: str
    link: str
    closing: str


def frontend_link(kind: str, uid: str, token: str) -> str:
    # In the fragment (#…): never sent to a server nor in a Referer header.
    return f'{settings.FRONTEND_URL.rstrip("/")}/#{kind}/{uid}/{token}'


def verification_content(link: str) -> EmailContent:
    return EmailContent(
        subject=_('Verify your email'),
        heading=_('Verify your email'),
        paragraphs=[_('Please verify your email address to activate your JUSTSAFE Trivia account.')],
        action=_('Verify email'),
        link=link,
        closing=_('If you did not create this account, you can ignore this email.'),
    )


def password_reset_content(link: str) -> EmailContent:
    return EmailContent(
        subject=_('Reset your password'),
        heading=_('Reset your password'),
        paragraphs=[_('Someone asked to reset the password of your JUSTSAFE Trivia account.')],
        action=_('Choose a new password'),
        link=link,
        closing=_('If it was not you, you can ignore this email: your password stays the same.'),
    )


def render_text(content: EmailContent) -> str:
    return '\n\n'.join([content.heading, *content.paragraphs, f'{content.action}: {content.link}', content.closing, ''])


def render_html(content: EmailContent) -> str:
    paragraphs = ''.join(f'<p>{escape(p)}</p>' for p in content.paragraphs)
    return (
        '<!doctype html><html><body style="font-family: sans-serif; font-size: 16px; line-height: 1.5;">'
        f'<h1 style="font-size: 22px;">{escape(content.heading)}</h1>{paragraphs}'
        f'<p><a href="{escape(content.link)}" style="display: inline-block; padding: 12px 20px; '
        'background: #0b5d63; color: #ffffff; border-radius: 8px; text-decoration: none; font-weight: bold;">'
        f'{escape(content.action)}</a></p>'
        f'<p>{escape(content.link)}</p><p>{escape(content.closing)}</p></body></html>'
    )


def build_message(to: str, content: EmailContent) -> EmailMultiAlternatives:
    message = EmailMultiAlternatives(subject=content.subject, body=render_text(content), to=[to])
    message.attach_alternative(render_html(content), 'text/html')
    return message


def deliver(message: EmailMultiAlternatives) -> None:
    def send():
        try:
            message.send()
        except Exception:  # The mail server's problem: logged, never shown to the person.
            logger.exception('An account email could not be sent.')

    if settings.ACCOUNT_EMAILS_IN_BACKGROUND:
        threading.Thread(target=send, daemon=True).start()
    else:
        send()


def send_verification_email(user: User) -> None:
    link = frontend_link('verify-email', uid_of(user), email_verification_tokens.make_token(user))
    deliver(build_message(user.email, verification_content(link)))


def send_password_reset_email(user: User) -> None:
    link = frontend_link('reset-password', uid_of(user), password_reset_tokens.make_token(user))
    deliver(build_message(user.email, password_reset_content(link)))
