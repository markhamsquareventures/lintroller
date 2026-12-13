<?php

namespace App\Http\Controllers;

final class InvoiceController
{
    public function store(): void
    {
        try {
            $this->save();
        } catch (\Exception $e) {
            report($e);
        }

        try {
            $this->save();
        } catch (\InvalidArgumentException|\LogicException $e) {
            abort(422);
        } finally {
            $this->cleanUp();
        }

        $run = function () {
            try {
                $this->save();
            } catch (\Throwable) {
            }
        };
    }

    public function destroy(): void
    {
        try {
            $this->save();
        } finally {
            $this->cleanUp();
        }
    }

    private function save(): void {}

    private function cleanUp(): void {}
}
