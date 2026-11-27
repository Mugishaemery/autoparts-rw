# Reference photos (you must add these)

The identifier can only recognise parts it has photos of.

1. Run `python build_index.py --init-folders` : creates one folder per catalogue part, named by OEM number.
2. Put 5 to 10 photos in each folder: different angles, light and backgrounds (phone photos are fine).
   Real parts from shops in Nyabugogo, Remera and Kicukiro are best (ask permission).
3. Put 2 to 3 DIFFERENT photos per part in `test_images/<OEM>/` for honest accuracy testing.
4. `python build_index.py` then `python evaluate.py --test-dir test_images`.
5. Commit `data/index.npz` so Railway ships it. Do not commit the photos (they make the image huge).
