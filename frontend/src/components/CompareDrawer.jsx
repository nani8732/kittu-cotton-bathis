import { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Scale, X } from 'lucide-react';
import { clearCompare, toggleCompareItem } from '../store/slices/uiSlice';

export default function CompareDrawer() {
  const dispatch = useDispatch();
  const compareItems = useSelector((state) => state.ui.compareItems);
  const [openModal, setOpenModal] = useState(false);

  if (compareItems.length === 0) return null;

  return (
    <>
      <div className="fixed bottom-4 left-1/2 z-40 flex -translate-x-1/2 items-center gap-3 rounded-2xl border border-orange-200 bg-white px-4 py-2.5 shadow-2xl">
        <Scale className="h-5 w-5 text-orange-600" />
        <span className="text-xs font-bold text-gray-800 sm:text-sm">
          {compareItems.length} product(s) selected to compare
        </span>
        <button
          onClick={() => setOpenModal(true)}
          disabled={compareItems.length < 2}
          className="btn-primary !px-3.5 !py-1.5 text-xs"
        >
          Compare Now
        </button>
        <button
          onClick={() => dispatch(clearCompare())}
          className="rounded-lg p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-700"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {openModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
          <div className="max-h-[90vh] w-full max-w-4xl overflow-auto rounded-3xl bg-white p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between border-b border-gray-100 pb-3">
              <h3 className="text-lg font-bold text-gray-900">Compare Cotton Wicks</h3>
              <button
                onClick={() => setOpenModal(false)}
                className="rounded-xl p-1.5 hover:bg-gray-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b">
                    <th className="py-3 pr-4 font-semibold text-gray-500">Attribute</th>
                    {compareItems.map((item) => (
                      <th key={item._id} className="min-w-[180px] px-4 py-3">
                        <div className="flex items-start justify-between gap-2">
                          <span className="font-bold text-gray-900">{item.name}</span>
                          <button
                            onClick={() => dispatch(toggleCompareItem(item))}
                            className="text-gray-400 hover:text-red-500"
                          >
                            <X className="h-4 w-4" />
                          </button>
                        </div>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  <tr>
                    <td className="py-3 font-medium text-gray-500">Price</td>
                    {compareItems.map((i) => (
                      <td key={i._id} className="px-4 py-3 font-bold text-orange-600">
                        ₹{i.sellingPrice}{' '}
                        <span className="text-xs font-normal text-gray-400 line-through">
                          ₹{i.regularPrice}
                        </span>
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3 font-medium text-gray-500">Type</td>
                    {compareItems.map((i) => (
                      <td key={i._id} className="px-4 py-3">{i.productType}</td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3 font-medium text-gray-500">Pieces per Pack</td>
                    {compareItems.map((i) => (
                      <td key={i._id} className="px-4 py-3 font-semibold">{i.packSize} wicks</td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3 font-medium text-gray-500">Net Weight</td>
                    {compareItems.map((i) => (
                      <td key={i._id} className="px-4 py-3">{i.weight}</td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3 font-medium text-gray-500">Burn Time</td>
                    {compareItems.map((i) => (
                      <td key={i._id} className="px-4 py-3">
                        {i.specifications?.burnTime || '45-60 mins'}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3 font-medium text-gray-500">Material</td>
                    {compareItems.map((i) => (
                      <td key={i._id} className="px-4 py-3">
                        {i.specifications?.material || '100% Pure Cotton'}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3 font-medium text-gray-500">Rating</td>
                    {compareItems.map((i) => (
                      <td key={i._id} className="px-4 py-3">{i.averageRating || 4.7} ★</td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
