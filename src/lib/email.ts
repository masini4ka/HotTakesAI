type EmailOptions = {
  to: string;
  subject: string;
  html: string;
};

export class EmailService {
  private apiKey: string;
  private fromEmail: string;

  constructor() {
    this.apiKey = process.env.RESEND_API_KEY || '';
    this.fromEmail = process.env.EMAIL_FROM || 'noreply@hottakesai.com';
  }

  async sendEmail(options: EmailOptions): Promise<boolean> {
    if (!this.apiKey) {
      console.warn('RESEND_API_KEY not set. Email sending will be mocked.');
      console.log('Would send email:', options);
      return true; // Mock success
    }

    try {
      const response = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${this.apiKey}`,
        },
        body: JSON.stringify({
          from: this.fromEmail,
          to: options.to,
          subject: options.subject,
          html: options.html,
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to send email');
      }

      return true;
    } catch (error) {
      console.error('Error sending email:', error);
      return false;
    }
  }

  generateIdeaEmailHtml(ideas: Array<{ title: string; elevatorPitch: string; overallScore: number }>): string {
    return `
      <!DOCTYPE html>
      <html>
        <head>
          <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .idea { background: #f9f9f9; padding: 15px; margin: 15px 0; border-radius: 5px; }
            .score { color: #4CAF50; font-weight: bold; }
            h1 { color: #2563eb; }
          </style>
        </head>
        <body>
          <div class="container">
            <h1>New Product Ideas for You</h1>
            <p>Here are ${ideas.length} new product ideas based on Reddit discussions:</p>
            ${ideas.map((idea) => `
              <div class="idea">
                <h2>${idea.title}</h2>
                <p>${idea.elevatorPitch}</p>
                <p><span class="score">Score: ${idea.overallScore}/10</span></p>
              </div>
            `).join('')}
            <p><a href="${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}">View all ideas →</a></p>
          </div>
        </body>
      </html>
    `;
  }
}

