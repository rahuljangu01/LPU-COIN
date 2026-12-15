import React from 'react';
import { Link } from 'react-router-dom';
import { Code2, Mail, Phone, ArrowLeft, GraduationCap } from 'lucide-react';

const Developer = () => {
  return (
    <div className="max-w-3xl mx-auto px-4 md:px-6 py-8 space-y-6">
      <Link
        to="/"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900"
      >
        <ArrowLeft size={15} /> Back to Home
      </Link>

      <div className="fintech-card rounded-3xl p-8 text-center space-y-5">
        <div className="w-16 h-16 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center mx-auto">
          <Code2 size={30} />
        </div>

        <div>
          <span className="inline-flex px-3 py-1 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-700 mb-2">
            About the Developer
          </span>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">Rahul Jangu</h1>
          <p className="text-sm text-slate-500 mt-1">
            Software Tester &amp; Full Stack Developer
          </p>
        </div>

        <p className="text-sm text-slate-600 max-w-xl mx-auto leading-relaxed">
          LPU Coin is a campus digital wallet platform designed for students and hostel vendors to
          enable quick QR payments, transparent wallet tracking, and daily hostel mess updates.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 text-left">
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/70">
            <p className="text-xs font-medium text-slate-500 flex items-center gap-1.5">
              <GraduationCap size={14} className="text-indigo-600" /> Education
            </p>
            <p className="text-xs font-semibold text-slate-900 mt-1">MCA — Lovely Professional University</p>
          </div>

          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/70">
            <p className="text-xs font-medium text-slate-500 flex items-center gap-1.5">
              <Mail size={14} className="text-indigo-600" /> Email
            </p>
            <a
              href="mailto:rahuljangu621@gmail.com"
              className="text-xs font-semibold text-indigo-600 hover:underline mt-1 block break-all"
            >
              rahuljangu621@gmail.com
            </a>
          </div>

          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/70">
            <p className="text-xs font-medium text-slate-500 flex items-center gap-1.5">
              <Phone size={14} className="text-indigo-600" /> Phone
            </p>
            <p className="text-xs font-semibold text-slate-900 mt-1">+91-7357106210</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Developer;
