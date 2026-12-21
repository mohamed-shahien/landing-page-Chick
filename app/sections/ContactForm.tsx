'use client';

import { useState, type ChangeEvent, type FormEvent } from 'react';

const ContactForm = () => {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    store: '',
    message: '',
  });

  const handleChange = (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    const formURL =
      'https://docs.google.com/forms/u/0/d/e/1FAIpQLSe2Y40a_hx36UM0WmvXmcZkT19Y58j_A6hejWkM0uyt4ci2nw/formResponse';
    const formBody = new URLSearchParams();
    formBody.append('entry.25397604', formData.name);
    formBody.append('entry.838003227', formData.email);
    formBody.append('entry.1467162486', formData.store);
    formBody.append('entry.2108675564', formData.message);

    fetch(formURL, {
      method: 'POST',
      mode: 'no-cors',
      body: formBody,
    })
      .then(() => {
        alert('تم إرسال البيانات بنجاح!');
        setFormData({
          name: '',
          email: '',
          store: '',
          message: '',
        });
      })
      .catch((err) => console.error('خطأ:', err));
  };
  return (
    <div>
      <form onSubmit={handleSubmit}>
        <div>
          <label htmlFor="name">الاسم الكامل</label>
          <input
            type="text"
            id="name"
            name="name"
            value={formData.name}
            onChange={handleChange}
            required
          />
        </div>
        <div>
          <label htmlFor="email">البريد الإلكتروني</label>
          <input
            type="email"
            id="email"
            name="email"
            value={formData.email}
            onChange={handleChange}
            required
          />
        </div>
        <div>
          <label htmlFor="store">المتجر</label>
          <input
            type="text"
            id="store"
            name="store"
            value={formData.store}
            onChange={handleChange}
            required
          />
        </div>
        <div>
          <label htmlFor="message">الرسالة</label>
          <textarea
            rows={3}
            id="message"
            name="message"
            value={formData.message}
            onChange={handleChange}
            required
          />
        </div>
        <div>
          <button className="btn" type="submit">
            إرسال
          </button>
        </div>
      </form>
    </div>
  );
};

export default ContactForm;
