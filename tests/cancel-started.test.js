import assert from 'node:assert/strict';
import {after, before, test} from 'node:test';
import {startTestServer} from './support/app-server.js';

let app;
before(async () => { app = await startTestServer(); });
after(async () => { await app.stop(); });

function localDateOffset(days) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

test('hủy lịch trong tương lai thì được', async () => {
  const tomorrow = localDateOffset(1);
  const created = await app.book({date: tomorrow, title: 'Họp ngày mai', startTime: '09:00', endTime: '10:00'});
  assert.equal(created.status, 201);
  const target = (await app.listBookings()).find((item) => item.title === 'Họp ngày mai');
  const response = await app.api(`/api/bookings/${target.id}/cancel`, 'PATCH', {scope: 'single'});
  assert.equal(response.status, 200);
  const saved = (await app.listBookings()).find((item) => item.id === target.id);
  assert.equal(saved.status, 'cancelled');
});

test('hủy lịch đã bắt đầu hoặc đã qua thì bị từ chối 409 và vẫn Đã đặt', async () => {
  const yesterday = localDateOffset(-1);
  const created = await app.book({date: yesterday, title: 'Họp hôm qua', startTime: '09:00', endTime: '10:00'});
  assert.equal(created.status, 201);
  const target = (await app.listBookings()).find((item) => item.title === 'Họp hôm qua');
  const response = await app.api(`/api/bookings/${target.id}/cancel`, 'PATCH', {scope: 'single'});
  assert.equal(response.status, 409);
  const saved = (await app.listBookings()).find((item) => item.id === target.id);
  assert.equal(saved.status, 'booked');
});

test('hủy các buổi còn lại chỉ hủy những buổi chưa bắt đầu', async () => {
  const yesterday = localDateOffset(-1);
  const created = await app.book({
    date: yesterday,
    title: 'Chuỗi họp tuần',
    startTime: '14:00',
    endTime: '15:00',
    repeatWeekly: true,
    weeks: 3,
  });
  assert.equal(created.status, 201);
  const seriesItems = (await app.listBookings()).filter((item) => item.title === 'Chuỗi họp tuần');
  assert.equal(seriesItems.length, 3);
  const [pastItem, futureItem1, futureItem2] = seriesItems;
  const response = await app.api(`/api/bookings/${pastItem.id}/cancel`, 'PATCH', {scope: 'following'});
  assert.equal(response.status, 200);
  assert.deepEqual(response.body.cancelledIds, [futureItem1.id, futureItem2.id]);
  const afterItems = (await app.listBookings()).filter((item) => item.title === 'Chuỗi họp tuần');
  assert.equal(afterItems.find((item) => item.id === pastItem.id).status, 'booked');
  assert.equal(afterItems.find((item) => item.id === futureItem1.id).status, 'cancelled');
  assert.equal(afterItems.find((item) => item.id === futureItem2.id).status, 'cancelled');
});
