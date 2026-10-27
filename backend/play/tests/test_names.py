from unittest import TestCase

from play.rules.names import display_labels, name_key, suffix


class DisplayLabelTests(TestCase):
    def test_unique_names_have_no_suffix(self):
        self.assertEqual(display_labels(['Ana', 'María', 'Pablo']), ['Ana', 'María', 'Pablo'])

    def test_equal_names_get_letters_in_join_order(self):
        self.assertEqual(display_labels(['María', 'Ana', 'María']), ['María (A)', 'Ana', 'María (B)'])

    def test_three_or_more_equal_names(self):
        self.assertEqual(
            display_labels(['Leo', 'Leo', 'Leo', 'Leo']), ['Leo (A)', 'Leo (B)', 'Leo (C)', 'Leo (D)']
        )

    def test_case_and_spaces_do_not_make_a_name_different(self):
        self.assertEqual(name_key('  maría  josé '), name_key('María José'))
        self.assertEqual(display_labels(['maría', 'MARÍA ']), ['maría (A)', 'MARÍA (B)'])

    def test_a_name_left_alone_loses_its_suffix(self):
        # In the lobby a namesake may leave: labels are derived again from who is there.
        self.assertEqual(display_labels(['María']), ['María'])

    def test_suffix_continues_after_z(self):
        self.assertEqual([suffix(i) for i in (0, 25, 26, 27)], ['A', 'Z', 'AA', 'AB'])
