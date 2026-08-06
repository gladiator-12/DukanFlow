import React, { useState } from 'react';
import { Printer, X, CheckCircle, Receipt, Building2, User as UserIcon, Phone, Calendar, CreditCard, ShieldAlert } from 'lucide-react';
import { Sale, Shop, Language } from '../types';
import { getTranslation } from '../i18n';

interface InvoiceModalProps {
  sale: Sale;
  shop: Shop;
  language: Language;
  onClose: () => void;
}

export const InvoiceModal: React.FC<InvoiceModalProps> = ({
  sale,
  shop,
  language,
  onClose,
}) => {
  const t = (key: Parameters<typeof getTranslation>[1]) => getTranslation(language, key);
  
  // Format choice: 'a4' or 'ticket'
  const [printFormat, setPrintFormat] = useState<'a4' | 'ticket'>('a4');

  const handlePrint = () => {
    window.print();
  };

  const formattedDate = new Date(sale.created_at).toLocaleString(
    language === 'ar' ? 'ar-MA' : language === 'fr' ? 'fr-FR' : 'en-US',
    {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }
  );

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
      <div className="bg-white rounded-3xl w-full max-w-2xl shadow-2xl border border-slate-200 overflow-hidden my-auto flex flex-col max-h-[90vh]">
        
        {/* Modal Controls Bar (Hidden during print) */}
        <div className="p-4 bg-slate-900 text-white flex flex-wrap items-center justify-between gap-3 print:hidden">
          <div className="flex items-center gap-2">
            <Receipt className="w-5 h-5 text-indigo-400" />
            <span className="font-bold text-sm sm:text-base">{t('invoice')}: {sale.invoice_number}</span>
          </div>

          <div className="flex items-center gap-3">
            {/* Format toggle buttons */}
            <div className="flex items-center bg-slate-800 rounded-xl p-1 border border-slate-700 text-xs font-semibold">
              <button
                onClick={() => setPrintFormat('a4')}
                className={`px-2.5 py-1 rounded-lg transition ${
                  printFormat === 'a4' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                {t('print_a4')}
              </button>
              <button
                onClick={() => setPrintFormat('ticket')}
                className={`px-2.5 py-1 rounded-lg transition ${
                  printFormat === 'ticket' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                {t('print_ticket')}
              </button>
            </div>

            <button
              onClick={handlePrint}
              className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-xl shadow-md shadow-emerald-600/30 flex items-center gap-1.5 transition"
            >
              <Printer className="w-4 h-4" />
              <span>{t('print_invoice')}</span>
            </button>

            <button
              onClick={onClose}
              className="p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Printable Area */}
        <div className="flex-1 overflow-y-auto p-6 sm:p-8 bg-slate-50 print:bg-white print:p-0">
          
          <div
            id="printable-facture"
            className={`mx-auto bg-white p-6 sm:p-8 rounded-2xl shadow-sm border border-slate-200 print:shadow-none print:border-none print:p-0 ${
              printFormat === 'ticket' ? 'max-w-[320px] text-xs font-mono' : 'max-w-xl text-sm'
            }`}
          >
            {/* Header: Shop Logo & Info */}
            <div className="text-center pb-6 border-b border-slate-200">
              {shop.logo_url ? (
                <img src={shop.logo_url} alt={shop.name} className="h-14 mx-auto mb-2 object-contain" />
              ) : (
                <div className="w-12 h-12 bg-indigo-600 text-white rounded-2xl mx-auto flex items-center justify-center font-bold text-xl mb-2 shadow-md">
                  <Building2 className="w-6 h-6" />
                </div>
              )}
              <h2 className="text-xl font-black text-slate-900 tracking-tight">{shop.name}</h2>
              <p className="text-xs text-slate-500 font-medium mt-1">{t('invoice')}</p>
            </div>

            {/* Status Banner if Cancelled */}
            {sale.status === 'cancelled' && (
              <div className="my-4 p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-700 text-center font-bold text-xs flex items-center justify-center gap-1.5">
                <ShieldAlert className="w-4 h-4" />
                <span>هذه الفاتورة ملغاة (FACTURE ANNULÉE)</span>
              </div>
            )}

            {/* Invoice Metadata */}
            <div className="py-4 border-b border-slate-200 grid grid-cols-2 gap-3 text-xs">
              <div>
                <span className="text-slate-400 block font-medium">{t('invoice_number')}:</span>
                <span className="font-bold text-slate-900 dir-ltr text-left inline-block">{sale.invoice_number}</span>
              </div>

              <div>
                <span className="text-slate-400 block font-medium">{t('invoice_date')}:</span>
                <span className="font-semibold text-slate-800">{formattedDate}</span>
              </div>

              <div>
                <span className="text-slate-400 block font-medium">{t('seller')}:</span>
                <span className="font-semibold text-slate-800">{sale.user_name || '—'}</span>
              </div>

              <div>
                <span className="text-slate-400 block font-medium">{t('payment_method')}:</span>
                <span className="font-bold text-indigo-600 capitalize">
                  {sale.payment_method === 'cash' ? t('payment_cash') : sale.payment_method === 'card' ? t('payment_card') : t('payment_credit')}
                </span>
              </div>

              {(sale.customer_name || sale.customer_phone) && (
                <div className="col-span-2 pt-2 border-t border-slate-100 flex flex-wrap items-center gap-4 text-xs text-slate-700">
                  {sale.customer_name && (
                    <span className="flex items-center gap-1">
                      <UserIcon className="w-3.5 h-3.5 text-slate-400" />
                      <strong>الزبون:</strong> {sale.customer_name}
                    </span>
                  )}
                  {sale.customer_phone && (
                    <span className="flex items-center gap-1">
                      <Phone className="w-3.5 h-3.5 text-slate-400" />
                      <strong>الهاتف:</strong> {sale.customer_phone}
                    </span>
                  )}
                </div>
              )}
            </div>

            {/* Items Table */}
            <div className="py-4">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-400 font-bold uppercase tracking-wider">
                    <th className="pb-2 text-right rtl:text-right ltr:text-left">{t('product_name')}</th>
                    <th className="pb-2 text-center">{t('quantity')}</th>
                    <th className="pb-2 text-right">{t('unit_price')}</th>
                    <th className="pb-2 text-right">{t('line_total')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium">
                  {sale.items && sale.items.map((item) => (
                    <tr key={item.id} className="text-slate-800">
                      <td className="py-2.5 text-right rtl:text-right ltr:text-left max-w-[160px] truncate font-semibold">
                        {item.product_name}
                      </td>
                      <td className="py-2.5 text-center font-bold text-indigo-600">{item.quantity}</td>
                      <td className="py-2.5 text-right text-slate-600">{item.unit_price.toFixed(2)}</td>
                      <td className="py-2.5 text-right font-bold text-slate-900">{item.line_total.toFixed(2)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Totals Summary */}
            <div className="pt-4 border-t border-slate-200 space-y-2 text-xs">
              <div className="flex justify-between text-slate-500">
                <span>{t('subtotal')}:</span>
                <span className="font-semibold">{sale.subtotal.toFixed(2)} {shop.currency}</span>
              </div>

              {sale.discount > 0 && (
                <div className="flex justify-between text-rose-600 font-medium">
                  <span>{t('discount')}:</span>
                  <span>- {sale.discount.toFixed(2)} {shop.currency}</span>
                </div>
              )}

              <div className="flex justify-between text-slate-900 text-base font-black pt-2 border-t border-slate-200">
                <span>{t('total_amount')}:</span>
                <span className="text-indigo-600 text-lg">{sale.total.toFixed(2)} {shop.currency}</span>
              </div>
            </div>

            {/* Footer Message */}
            <div className="mt-8 text-center pt-4 border-t border-dashed border-slate-200 text-slate-400 text-xs font-medium">
              <p className="flex items-center justify-center gap-1 text-slate-600 font-bold mb-1">
                <CheckCircle className="w-3.5 h-3.5 text-emerald-500" />
                <span>{t('thank_you')}</span>
              </p>
              <p className="text-[10px] text-slate-400">{shop.name} • DukanFlow POS</p>
            </div>

          </div>

        </div>

      </div>

      {/* Embedded Print CSS */}
      <style>{`
        @media print {
          body * {
            visibility: hidden;
          }
          #printable-facture, #printable-facture * {
            visibility: visible;
          }
          #printable-facture {
            position: absolute;
            left: 0;
            top: 0;
            width: 100%;
            margin: 0;
            padding: 15px;
            box-shadow: none !important;
            border: none !important;
          }
        }
      `}</style>

    </div>
  );
};
